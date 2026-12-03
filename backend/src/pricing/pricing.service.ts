import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/error.middleware.js";

import type { Configuration } from "./pricing.types.js";

export const money = (n: number) =>
  Math.round((n + Number.EPSILON) * 100) / 100;

export function calculatePrice(
  product: any,
  input: any,
  vatRate = 0.2,
  currency = "gbp",
) {
  const widthMm = Number(input.widthMm),
    heightMm = Number(input.heightMm),
    quantity = Number(input.quantity);

  if (
    ![widthMm, heightMm, quantity].every(Number.isFinite) ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 100000
  )
    throw new AppError(
      "Choose valid dimensions and a whole quantity between 1 and 100,000.",
      400,
    );

  if (
    widthMm < product.minWidthMm ||
    widthMm > product.maxWidthMm ||
    heightMm < product.minHeightMm ||
    heightMm > product.maxHeightMm
  )
    throw new AppError(
      `Size must be ${product.minWidthMm}?${product.maxWidthMm} mm wide and ${product.minHeightMm}?${product.maxHeightMm} mm high.`,
      400,
    );

  const materials = JSON.parse(product.materialsJson),
    finishes = JSON.parse(product.finishesJson),
    tiers = JSON.parse(product.volumeTiersJson);

  const material = materials.find((m: any) => m.id === input.materialId),
    finish = finishes.find((f: any) => f.id === input.finishId);

  if (!material || !finish)
    throw new AppError("Choose an available material and finish.", 400);

  const tier = tiers
    .filter((t: any) => quantity >= t.minQty)
    .sort((a: any, b: any) => b.minQty - a.minQty)[0];

  const discountPct = tier?.discountPct || 0,
    areaSqCm = (widthMm * heightMm) / 100;

  const baseUnits =
    areaSqCm * product.ratePerSqCm * material.multiplier * quantity;

  const volumeDiscount = money((baseUnits * discountPct) / 100),
    printing = money(baseUnits - volumeDiscount),
    finishing = money(finish.flatFee + finish.perUnitFee * quantity);

  const subtotal = money(product.baseSetupFee + printing + finishing),
    vat = money(subtotal * vatRate),
    total = money(subtotal + vat);

  if (
    !Number.isSafeInteger(Math.round(total * 100)) ||
    total <= 0 ||
    total > 999999
  )
    throw new AppError(
      "This configuration exceeds the online order limit.",
      400,
    );

  const configuration: Configuration = {
    widthMm,
    heightMm,
    quantity,
    materialId: material.id,
    finishId: finish.id,
    orientation: widthMm >= heightMm ? "landscape" : "portrait",
  };

  return {
    configuration,
    pricing: {
      currency,
      setupFee: money(product.baseSetupFee),
      printing,
      finishing,
      volumeDiscount,
      discountPct,
      subtotal,
      vatRate,
      vat,
      total,
      unitPrice: money(total / quantity),
      materialName: material.name,
      finishName: finish.name,
      quantity,
      areaSqCm: money(areaSqCm),
    },
  };
}

export async function getPrice(productId: string, configuration: unknown) {
  const product = await prisma.product.findFirst({
    where: { id: productId, isActive: true },
  });
  if (!product) throw new AppError("Product not found.", 404);
  return calculatePrice(
    product,
    configuration || {},
    env.VAT_RATE,
    env.CURRENCY,
  );
}
