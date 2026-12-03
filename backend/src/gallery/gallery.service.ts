import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";
import type { SafeUser } from "../auth/auth.types.js";
import { readStoredUpload } from "../storage/storage.service.js";
import type { CreateGalleryInput } from "./gallery.types.js";


// get a gallery image by its ID, ensuring it exists and is a PNG image
export async function getGalleryImage(id: string) {
  const item = await prisma.galleryItem.findUnique({ where: { id } });
  if (!item?.imageUploadId) throw new AppError("Image not found.", 404);
  const upload = await prisma.upload.findUniqueOrThrow({
    where: { id: item.imageUploadId },
  });
  if (upload.mime !== "image/png") throw new AppError("Image not found.", 404);
  return readStoredUpload(upload);
}

// create a new gallery item for a division, ensuring the division exists and the input is valid
export async function createGalleryItem(
  user: SafeUser,
  input: CreateGalleryInput,
) {
  const division = await prisma.division.findUnique({
    where: { id: String(input.divisionId) },
  });
  if (!division) throw new AppError("Division not found.", 404);
  const title = String(input.title || "")
    .trim()
    .slice(0, 120);
  if (!title) throw new AppError("Gallery title is required.", 400);
  let imageUploadId = null;
  if (input.imageUploadId) {
    const upload = await prisma.upload.findFirst({
      where: { id: String(input.imageUploadId), userId: user.id },
    });
    if (!upload || upload.mime !== "image/png") throw new AppError("Upload your gallery image first.", 400);
    imageUploadId = upload.id;
  }
  return prisma.galleryItem.create({
    data: {
      divisionId: division.id,
      divisionSlug: division.slug,
      title,
      clientName: String(input.clientName || "Studio work").slice(0, 120),
      specsSummary: String(input.specsSummary || "").slice(0, 500),
      materialUsed: String(input.materialUsed || "").slice(0, 120),
      quantityProduced: Math.max(
        1,
        Math.min(100000, Math.floor(Number(input.quantityProduced) || 1)),
      ),
      accentHex: division.accentColor,
      imageUploadId,
    },
  });
}

// delete a gallery item by its ID, ensuring it exists
export async function deleteGalleryItem(id: string) {
  await prisma.galleryItem.delete({ where: { id } });
}
