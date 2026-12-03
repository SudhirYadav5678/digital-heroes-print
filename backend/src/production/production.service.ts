import JSZip from "jszip";
import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";
import type { SafeUser } from "../auth/auth.types.js";
import type { Download } from "../utils/download.types.js";
import type { PrintFile } from "../print/print.types.js";
import { ownedOrder } from "../orders/orders.access.js";
import { orderDto } from "../orders/orders.mapper.js";
import { makePrintFiles } from "../print/print.service.js";
import { readPrivate } from "../storage/storage.service.js";
import { notify } from "../notifications/notifications.service.js";
import { safeName } from "../utils/file.utils.js";
import { stages, pageNumber, canDownloadProduction } from "./production.utils.js";
import type { JobsQuery } from "./production.types.js";

export async function listJobs(query: JobsQuery) {
  const status = query.status ? String(query.status) : undefined,
    q = String(query.q || "").trim(),
    divisionSlug = query.division ? String(query.division) : undefined;

  const from = query.from ? new Date(String(query.from)) : undefined,
    to = query.to ? new Date(String(query.to) + "T23:59:59.999Z") : undefined;

  if (
    (from && !Number.isFinite(from.getTime())) ||
    (to && !Number.isFinite(to.getTime()))
  )
    throw new AppError("Invalid date filter.", 400);

  const where: any = {
    ...(status ? { status } : {}),
    ...(divisionSlug ? { divisionSlug } : {}),
    ...(from || to
      ? {
          createdAt: {
            ...(from ? { gte: from } : {}),
            ...(to ? { lte: to } : {}),
          },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q } },
            { customerEmail: { contains: q } },
            { customerName: { contains: q } },
            { productName: { contains: q } },
          ],
        }
      : {}),
  };

  const page = pageNumber(query.page, 1, 1, 100000),
    limit = pageNumber(query.limit, 30);

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { proofVersions: { orderBy: { version: "desc" } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);
  return { jobs: orders.map((o) => orderDto(o, true)), total, page, limit };
}

const generating = new Set<string>();
export async function generateFiles(id: string, user: SafeUser) {
  const order = await ownedOrder(String(id), user),
    proof = order.proofVersions.find(
      (p) => p.version === order.activeProofVersion,
    );

  if (
    order.paymentStatus !== "PAID" ||
    !proof ||
    proof.status !== "APPROVED" ||
    order.approvedProofVersion !== proof.version
  )
    throw new AppError(
      "Production files require payment and approval of the latest proof.",
      409,
    );

  if (generating.has(order.id))
    throw new AppError("Files are already being generated.", 409);

  generating.add(order.id);
  try {
    const product = await prisma.product.findUniqueOrThrow({
        where: { id: order.productId },
      }),
      files = await makePrintFiles(order, product, proof);
    const changed = await prisma.order.updateMany({
      where: {
        id: order.id,
        activeProofVersion: proof.version,
        approvedProofVersion: proof.version,
        paymentStatus: "PAID",
      },
      data: { readyForProduction: true, printFilesJson: JSON.stringify(files) },
    });
    if (!changed.count)
      throw new AppError(
        "The approved proof changed while files were generated. Generate again from the latest approval.",
        409,
      );
    return { files: files.map((f) => ({ name: f.name, mime: f.mime })) };
  } finally {
    generating.delete(order.id);
  }
}

export async function updateStatus(
  id: string,
  user: SafeUser,
  nextStatus: unknown,
) {
  const order = await ownedOrder(String(id), user),
    status = String(nextStatus);
  if (!stages.includes(status))
    throw new AppError("Unknown pipeline stage.", 400);
  if (order.status === "COMPLETED")
    throw new AppError(
      "Completed jobs are archived. Reorder to create a new job.",
      409,
    );
  if (status === "PRODUCTION" && !canDownloadProduction(order))
    throw new AppError(
      "Approve the latest proof, record payment, and generate files before production.",
      409,
    );
  if (
    status === "COMPLETED" &&
    (order.status !== "PRODUCTION" || !canDownloadProduction(order))
  )
    throw new AppError(
      "Only a production-ready job in production can be completed.",
      409,
    );
  if (order.status === "PRODUCTION" && status !== "COMPLETED")
    throw new AppError("An active production job cannot return to proof.", 409);
  if (status === "PRODUCTION" && order.status !== "PROOF")
    throw new AppError("Move the job to PROOF before production.", 409);
  if (
    !["ARTWORK", "PROOF", "QUOTE", "ORDER", "PRODUCTION", "COMPLETED"].includes(
      status,
    )
  )
    throw new AppError("Invalid stage.", 400);
  await prisma.order.update({ where: { id: order.id }, data: { status } });
  await notify(
    order,
    "ORDER_STATUS",
    `Your job is ${status.toLowerCase()}`,
    `Your order has moved to ${status.toLowerCase()}.`,
  );
  return { ok: true };
}

export async function downloadFiles(
  id: string,
  user: SafeUser,
  name?: string,
): Promise<Download> {
  const order = await ownedOrder(id, user);
  if (!canDownloadProduction(order))
    throw new AppError("Production files are locked.", 403);
  const files: PrintFile[] = JSON.parse(order.printFilesJson);
  if (name) {
    const file = files.find((file) => file.name === name);
    if (!file) throw new AppError("File not found.", 404);
    return {
      data: await readPrivate("orders/" + file.path, file.storage),
      mime: file.mime,
      filename: file.name,
    };
  }
  const zip = new JSZip();
  for (const file of files)
    zip.file(file.name, await readPrivate("orders/" + file.path, file.storage));
  return {
    data: await zip.generateAsync({ type: "nodebuffer" }),
    mime: "application/zip",
    filename: safeName(order.orderNumber) + "_production.zip",
  };
}
