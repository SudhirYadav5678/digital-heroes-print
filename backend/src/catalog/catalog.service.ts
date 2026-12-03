import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";
import type {
  FinishOption,
  MaterialOption,
  ProductDto,
  SizePreset,
  TemplateElement,
  VolumeTier,
} from "./catalog.types.js";

function mapProduct(row: {
  id: string;
  divisionId: string;
  slug: string;
  name: string;
  description: string;
  baseSetupFee: number;
  ratePerSqCm: number;
  minWidthMm: number;
  maxWidthMm: number;
  minHeightMm: number;
  maxHeightMm: number;
  defaultWidthMm: number;
  defaultHeightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  dpi: number;
  supportsVariableData: boolean;
  supportsUpload: boolean;
  materialsJson: string;
  finishesJson: string;
  volumeTiersJson: string;
  sizePresetsJson: string;
  xeroAccountCode: string;
  isActive: boolean;
}): ProductDto {
  return {
    id: row.id,
    divisionId: row.divisionId,
    slug: row.slug,
    name: row.name,
    description: row.description,
    baseSetupFee: row.baseSetupFee,
    ratePerSqCm: row.ratePerSqCm,
    minWidthMm: row.minWidthMm,
    maxWidthMm: row.maxWidthMm,
    minHeightMm: row.minHeightMm,
    maxHeightMm: row.maxHeightMm,
    defaultWidthMm: row.defaultWidthMm,
    defaultHeightMm: row.defaultHeightMm,
    bleedMm: row.bleedMm,
    safeMarginMm: row.safeMarginMm,
    dpi: row.dpi,
    supportsVariableData: row.supportsVariableData,
    supportsUpload: row.supportsUpload,
    materials: JSON.parse(row.materialsJson) as MaterialOption[],
    finishes: JSON.parse(row.finishesJson) as FinishOption[],
    volumeTiers: JSON.parse(row.volumeTiersJson) as VolumeTier[],
    sizePresets: JSON.parse(row.sizePresetsJson) as SizePreset[],
    xeroAccountCode: row.xeroAccountCode,
    isActive: row.isActive,
  };
}

export async function getCatalog(divisionSlug?: string) {
  const divisions = await prisma.division.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const matchedDiv = divisionSlug
    ? divisions.find((d) => d.slug === divisionSlug)
    : undefined;

  const [productRows, templateRows, galleryItems] = await Promise.all([
    prisma.product.findMany({
      where: {
        isActive: true,
        ...(matchedDiv ? { divisionId: matchedDiv.id } : {}),
      },
    }),
    prisma.template.findMany({
      where: matchedDiv ? { divisionId: matchedDiv.id } : undefined,
    }),
    prisma.galleryItem.findMany({
      where: matchedDiv ? { divisionId: matchedDiv.id } : undefined,
    }),
  ]);

  return {
    divisions,
    products: productRows.map(mapProduct),
    templates: templateRows.map((t) => ({
      id: t.id,
      productId: t.productId,
      divisionId: t.divisionId,
      name: t.name,
      description: t.description,
      defaultOrientation: t.defaultOrientation,
      backgroundColor: t.backgroundColor,
      elements: JSON.parse(t.elementsJson) as TemplateElement[],
    })),
    galleryItems,
  };
}

export async function getDivisions() {
  return prisma.division.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getProductByIdOrSlug(
  identifier: string,
): Promise<ProductDto> {
  const row = await prisma.product.findFirst({
    where: {
      OR: [{ id: identifier }, { slug: identifier }],
    },
  });
  if (!row) {
    throw new AppError("Product not found.", 404);
  }
  return mapProduct(row);
}

export async function createParameterProduct(input: {
  divisionId: string;
  name: string;
  description?: string;
  baseSetupFee?: number;
  ratePerSqCm?: number;
  minWidthMm?: number;
  maxWidthMm?: number;
  minHeightMm?: number;
  maxHeightMm?: number;
  defaultWidthMm?: number;
  defaultHeightMm?: number;
  supportsVariableData?: boolean;
  xeroAccountCode?: string;
  materials?: MaterialOption[];
  finishes?: FinishOption[];
  volumeTiers?: VolumeTier[];
}) {
  if (!input.divisionId || !input.name?.trim()) {
    throw new AppError("Division ID and product name are required.", 400);
  }

  const division = await prisma.division.findUnique({
    where: { id: input.divisionId },
  });
  if (!division) {
    throw new AppError("Division not found.", 404);
  }

  const slugBase = input.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

  const defaultW = input.defaultWidthMm ?? 100;
  const defaultH = input.defaultHeightMm ?? 70;

  const created = await prisma.product.create({
    data: {
      divisionId: division.id,
      slug,
      name: input.name.trim(),
      description:
        input.description?.trim() || "Parameter-driven custom print product.",
      baseSetupFee: input.baseSetupFee ?? 15,
      ratePerSqCm: input.ratePerSqCm ?? 0.012,
      minWidthMm: input.minWidthMm ?? 25,
      maxWidthMm: input.maxWidthMm ?? 450,
      minHeightMm: input.minHeightMm ?? 25,
      maxHeightMm: input.maxHeightMm ?? 450,
      defaultWidthMm: defaultW,
      defaultHeightMm: defaultH,
      bleedMm: division.bleedMm,
      safeMarginMm: 5,
      dpi: division.dpi,
      supportsVariableData: Boolean(input.supportsVariableData),
      supportsUpload: true,
      materialsJson: JSON.stringify(
        input.materials ?? [
          {
            id: "mat-std",
            name: "Standard Industrial Stock",
            multiplier: 1.0,
            thickness: "250 micron",
          },
        ],
      ),
      finishesJson: JSON.stringify(
        input.finishes ?? [
          {
            id: "fin-std",
            name: "Matte Protective Seal",
            flatFee: 0,
            perUnitFee: 0.02,
          },
        ],
      ),
      volumeTiersJson: JSON.stringify(
        input.volumeTiers ?? [
          { minQty: 50, discountPct: 10 },
          { minQty: 100, discountPct: 18 },
          { minQty: 250, discountPct: 28 },
        ],
      ),
      sizePresetsJson: JSON.stringify([
        {
          id: "pre-1",
          label: `${defaultW}×${defaultH}mm Standard`,
          widthMm: defaultW,
          heightMm: defaultH,
        },
      ]),
      xeroAccountCode: input.xeroAccountCode || "200",
    },
  });

  return mapProduct(created);
}

export async function updateParameterProduct(
  id: string,
  patch: {
    baseSetupFee?: number;
    ratePerSqCm?: number;
    isActive?: boolean;
  },
) {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Product not found.", 404);
  }

  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...(typeof patch.baseSetupFee === "number"
        ? { baseSetupFee: patch.baseSetupFee }
        : {}),
      ...(typeof patch.ratePerSqCm === "number"
        ? { ratePerSqCm: patch.ratePerSqCm }
        : {}),
      ...(typeof patch.isActive === "boolean"
        ? { isActive: patch.isActive }
        : {}),
    },
  });

  return mapProduct(updated);
}

export async function getAdminProducts() {
  return (
    await prisma.product.findMany({ orderBy: { createdAt: "desc" } })
  ).map(mapProduct);
}
export async function createDivision(input: {
  name?: string;
  tagline?: string;
  description?: string;
}) {
  const name = String(input.name || "")
    .trim()
    .slice(0, 80);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  if (!slug) throw new AppError("Division name is required.", 400);
  return prisma.division.create({
    data: {
      name,
      slug,
      tagline: String(input.tagline || "Custom made. Expertly finished.").slice(
        0,
        120,
      ),
      description: String(input.description || name).slice(0, 2000),
      sortOrder: await prisma.division.count(),
    },
  });
}
