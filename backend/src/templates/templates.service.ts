import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";
import { normalizeDesign } from "../designer/design.utils.js";
import type { CreateTemplateInput } from "./templates.types.js";


// create a new template for a product 
// this function checks that the product exists, validates the input, normalizes the design, and creates a new template in the database
export async function createTemplate(input: CreateTemplateInput) {
  const product = await prisma.product.findUnique({
    where: { id: String(input.productId) },
  });
  if (!product) throw new AppError("Product not found.", 404);
  const name = String(input.name || "")
    .trim()
    .slice(0, 120);
  if (!name) throw new AppError("Template name is required.", 400);
  const design = normalizeDesign(
    input.design,
    { widthMm: product.defaultWidthMm, heightMm: product.defaultHeightMm },
    product.safeMarginMm,
  );
  if (
    design.artworkUploadId ||
    design.elements.some((element) => element.type === "image")
  )
    throw new AppError(
      "Shared templates must use text and vector shapes; customers can upload their own logos.",
      400,
    );
  return prisma.template.create({
    data: {
      name,
      description: String(input.description || "").slice(0, 1000),
      productId: product.id,
      divisionId: product.divisionId,
      backgroundColor: design.backgroundColor,
      elementsJson: JSON.stringify(design.elements),
    },
  });
}

// delete a template by its ID
export async function deleteTemplate(id: string) {
  await prisma.template.delete({ where: { id } });
}
