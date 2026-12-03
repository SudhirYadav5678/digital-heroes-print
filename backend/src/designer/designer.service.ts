import type { Configuration } from "../pricing/pricing.types.js";
import { getOwnedCsv, storeInlineCsv } from "../uploads/uploads.service.js";
import type { Product } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/error.middleware.js";
import { calculatePrice } from "../pricing/pricing.service.js";
import { readStoredUpload } from "../storage/storage.service.js";
import { ownedOrder } from "../orders/orders.access.js";
import { renderProof } from "../print/proof.renderer.js";
import {
  normalizeDesign,
  parseVariableCsv,
  validateFitting,
} from "./design.utils.js";
import type { Design, DesignInput } from "./designer.types.js";
import type { SafeUser } from "../auth/auth.types.js";

// prepare a design for proofing or ordering, ensuring the product exists, the user owns any referenced uploads, and the artwork meets resolution requirements
export async function assertUploadOwnership(design: Design, userId: string) {
  const ids = [
    design.artworkUploadId,
    ...design.elements.filter((e) => e.type === "image").map((e) => e.uploadId),
  ].filter(Boolean) as string[];
  if (design.elements.some((e) => e.type === "image" && !e.uploadId))
    throw new AppError("Upload a logo for each image element.", 400);
  if (ids.length) {
    const uploads = await prisma.upload.findMany({
      where: { id: { in: ids }, userId },
    });
    if (uploads.length !== new Set(ids).size)
      throw new AppError(
        "An artwork upload is missing or belongs to another account.",
        403,
      );
    if (uploads.some((upload) => upload.mime !== "image/png"))
      throw new AppError(
        "Only image uploads can be used as artwork or logos.",
        400,
      );
  }
}

// prepare a design for proofing or ordering, ensuring the product exists, the user owns any referenced uploads, and the artwork meets resolution requirements
export async function prepareDesign(
  product: Product,
  input: DesignInput,
  userId: string,
) {
  const { configuration, pricing } = calculatePrice(
    product,
    input.configuration,
    env.VAT_RATE,
    env.CURRENCY,
  );

  const design = normalizeDesign(
    input.design,
    configuration,
    product.safeMarginMm,
  );
  await assertUploadOwnership(design, userId);

  for (const asset of [
    ...(design.artworkUploadId
      ? [
        {
          id: design.artworkUploadId,
          w: configuration.widthMm,
          h: configuration.heightMm,
        },
      ]
      : []),
    ...design.elements
      .filter((e) => e.type === "image")
      .map((e) => ({ id: e.uploadId!, w: e.widthMm, h: e.heightMm })),
  ]) {
    const upload = await prisma.upload.findUniqueOrThrow({
      where: { id: asset.id },
    }),
      bytes = await readStoredUpload(upload);
    const pxW = bytes.readUInt32BE(16),
      pxH = bytes.readUInt32BE(20),
      effective = Math.min(pxW / asset.w, pxH / asset.h) * 25.4;

    if (effective < product.dpi * 0.98)
      throw new AppError(
        `Artwork resolution is ${Math.round(effective)} DPI at this size. Upload a higher-resolution file or reduce its dimensions (${product.dpi} DPI required).`,
        400,
      );
  }


  // prepare data
  const fitting = await prepareVariableData(
    product,
    design,
    configuration,
    input,
    userId,
  );

  return { configuration, pricing, design, fitting };
}


// design preview for a product, ensuring the product exists, the user owns any referenced uploads, and the artwork meets resolution requirements
export async function previewDesign(user: SafeUser, input: DesignInput) {
  const product = await prisma.product.findUnique({
    where: { id: String(input.productId) },
  });
  if (!product) throw new AppError("Product not found.", 404);
  const revision =
    user.role === "ADMIN" && input.revisionOrderId
      ? await ownedOrder(String(input.revisionOrderId), user)
      : null;
  if (revision && revision.productId !== product.id)
    throw new AppError("Revision product mismatch.", 400);
  const result = await prepareDesign(
    product,
    input,
    revision?.userId || user.id,
  );
  return {
    ...result,
    svg: await renderProof(
      result.design,
      result.configuration,
      result.configuration.variableData?.[0],
    ),
  };
}

// Files are looked up by owner and MIME type; client-supplied Cloudinary URLs are never trusted.
export async function prepareVariableData(
  product: Product,
  design: Design,
  configuration: Configuration,
  input: Pick<DesignInput, "csv" | "csvUploadId">,
  userId: string,
) {
  if (input.csv !== undefined && typeof input.csv !== "string")
    throw new AppError("CSV data must be text.", 400);
  let text = (input.csv || "").replace(/^\uFEFF/, "");
  let csvUploadId = input.csvUploadId;
  if (
    csvUploadId !== undefined &&
    (typeof csvUploadId !== "string" || csvUploadId.length > 100)
  )
    throw new AppError("Invalid CSV upload reference.", 400);
  if (csvUploadId) {
    const stored = await getOwnedCsv(csvUploadId, userId);
    if (input.csv !== undefined && text !== stored.text)
      throw new AppError(
        "CSV data changed after upload. Upload the edited CSV before continuing.",
        400,
      );
    text = stored.text;
  }

  const rows = parseVariableCsv(text, design, product, configuration.quantity);
  const fitting = validateFitting(design, rows);
  if (fitting.warnings.length) throw new AppError(fitting.warnings[0], 400);
  delete configuration.variableData;
  delete configuration.csvUploadId;
  if (rows.length) {
    csvUploadId ||= await storeInlineCsv(userId, text);
    configuration.variableData = rows;
    configuration.csvUploadId = csvUploadId;
  }
  return fitting;
}
