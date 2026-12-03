import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";
import type { SafeUser } from "../auth/auth.types.js";
import { prepareDesign } from "../designer/designer.service.js";
import type { SaveDesignInput } from "./designs.types.js";

// list all saved designs for a user, including their product information and parsed configuration and design state
export async function listDesigns(user: SafeUser) {
  const designs = await prisma.savedDesign.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: { product: { select: { name: true, slug: true } } },
  });
  return {
    designs: designs.map((d) => ({
      ...d,
      configuration: JSON.parse(d.configurationJson),
      design: JSON.parse(d.designStateJson),
    })),
  };
}

// get a saved design by its ID, ensuring it belongs to the user and parsing its configuration and design state
export async function saveDesign(user: SafeUser, input: SaveDesignInput) {
  const product = await prisma.product.findFirst({
    where: { id: String(input.productId), isActive: true },
  });
  if (!product) throw new AppError("Product not found.", 404);
  const p = await prepareDesign(product, input, user.id);
  const name = String(input.name || "Untitled design")
    .trim()
    .slice(0, 100);
  if (!name) throw new AppError("Give your design a name.", 400);
  const design = await prisma.savedDesign.create({
    data: {
      userId: user.id,
      productId: product.id,
      name,
      configurationJson: JSON.stringify(p.configuration),
      designStateJson: JSON.stringify(p.design),
      fitScore: p.fitting.score,
      fitWarningsJson: JSON.stringify(p.fitting.warnings),
    },
  });
  return { design };
}

// delete a saved design by its ID, ensuring it belongs to the user
export async function deleteDesign(id: string, user: SafeUser) {
  await prisma.savedDesign.deleteMany({ where: { id, userId: user.id } });
}
