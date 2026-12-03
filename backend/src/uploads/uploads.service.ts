import crypto from "node:crypto";
import { loadImage } from "@napi-rs/canvas";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/error.middleware.js";
import type { SafeUser } from "../auth/auth.types.js";
import { ownedOrder } from "../orders/orders.access.js";
import { writePrivate, readStoredUpload } from "../storage/storage.service.js";
import { normalizeImage } from "./image.utils.js";
import { validateCsv, MAX_CSV_BYTES } from "./csv.utils.js";
import type { UploadInput } from "./uploads.types.js";


// decode a base64-encoded upload, ensuring it is within the specified size limit and contains valid characters
function decodeUpload(input: UploadInput, maxBytes: number) {
  if (
    typeof input.base64 !== "string" ||
    input.base64.length > Math.ceil((maxBytes * 4) / 3) + 100 ||
    !/^[A-Za-z0-9+/=\r\n]+$/.test(input.base64)
  )
    throw new AppError(
      `Upload a valid file up to ${maxBytes / 1024 / 1024} MB.`,
      400,
    );
  const bytes = Buffer.from(input.base64, "base64");
  if (!bytes.length || bytes.length > maxBytes)
    throw new AppError(
      `Files must be between 1 byte and ${maxBytes / 1024 / 1024} MB.`,
      400,
    );
  return bytes;
}
async function uploadOwner(user: SafeUser, orderId?: string) {
  if (!orderId) return user.id;
  if (user.role !== "ADMIN")
    throw new AppError(
      "Only studio administrators can attach artwork to a customer job.",
      403,
    );
  const job = await ownedOrder(String(orderId), user);
  if (["PRODUCTION", "COMPLETED"].includes(job.status))
    throw new AppError("This job can no longer accept revised artwork.", 409);
  return job.userId;
}
async function persistUpload(
  userId: string,
  name: string,
  bytes: Buffer,
  mime: string,
  extension: string,
) {
  const usage = await prisma.upload.aggregate({
    where: { userId },
    _sum: { size: true },
  });
  if ((usage._sum.size || 0) + bytes.length > 100 * 1024 * 1024)
    throw new AppError(
      "Your upload storage has reached the 100 MB limit.",
      413,
    );
  const filename = crypto.randomUUID() + extension;
  const storage = await writePrivate("uploads/" + filename, bytes, mime);
  const upload = await prisma.upload.create({
    data: {
      userId,
      name,
      mime,
      path: filename,
      size: bytes.length,
      storageJson: JSON.stringify(storage),
    },
  });
  return { upload, storageProvider: storage.provider };
}
export async function createImageUpload(user: SafeUser, input: UploadInput) {
  const userId = await uploadOwner(user, input.orderId);
  const name = String(input.name || "artwork").slice(0, 180);
  const bytes = decodeUpload(input, env.MAX_UPLOAD_BYTES);
  const png = await normalizeImage(bytes, name);
  const { upload, storageProvider } = await persistUpload(
    userId,
    name,
    png,
    "image/png",
    ".png",
  );
  const image = await loadImage(png);
  return {
    id: upload.id,
    name,
    kind: "image" as const,
    mime: "image/png",
    width: image.width,
    height: image.height,
    url: `/api/v1/uploads/${upload.id}`,
    storageProvider,
  };
}
export async function createCsvUpload(user: SafeUser, input: UploadInput) {
  const userId = await uploadOwner(user, input.orderId);
  const name = String(input.name || "variable-data.csv").slice(0, 180);
  if (!name.toLowerCase().endsWith(".csv"))
    throw new AppError("Choose a file with a .csv extension.", 400);
  const csv = validateCsv(
    decodeUpload(input, Math.min(MAX_CSV_BYTES, env.MAX_UPLOAD_BYTES)),
  );
  const { upload, storageProvider } = await persistUpload(
    userId,
    name,
    Buffer.from(csv.text, "utf8"),
    "text/csv",
    ".csv",
  );
  return {
    id: upload.id,
    name,
    kind: "csv" as const,
    mime: "text/csv",
    text: csv.text,
    headers: csv.headers,
    rowCount: csv.rowCount,
    url: `/api/v1/uploads/${upload.id}`,
    storageProvider,
  };
}
export function createUpload(user: SafeUser, input: UploadInput) {
  return input.kind === "csv" ||
    String(input.name || "")
      .toLowerCase()
      .endsWith(".csv")
    ? createCsvUpload(user, input)
    : createImageUpload(user, input);
}
export async function getUpload(id: string, user: SafeUser) {
  const upload = await prisma.upload.findUnique({ where: { id } });
  if (!upload || (upload.userId !== user.id && user.role !== "ADMIN"))
    throw new AppError("Upload not found.", 404);
  return {
    data: await readStoredUpload(upload),
    mime: upload.mime,
    name: upload.name,
  };
}
export async function getOwnedCsv(id: string, userId: string) {
  const upload = await prisma.upload.findFirst({
    where: { id, userId, mime: "text/csv" },
  });
  if (!upload)
    throw new AppError(
      "CSV file not found or not owned by this customer.",
      403,
    );
  return validateCsv(await readStoredUpload(upload));
}

export async function storeInlineCsv(userId: string, text: string) {
  const csv = validateCsv(Buffer.from(text, "utf8"));
  const { upload } = await persistUpload(
    userId,
    "variable-data.csv",
    Buffer.from(csv.text, "utf8"),
    "text/csv",
    ".csv",
  );
  return upload.id;
}
