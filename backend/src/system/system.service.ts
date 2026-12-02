import { prisma } from "../config/prisma";
import { env } from "../config/env";
export function getPublicConfig() {
  return {
    demo: env.DEMO_MODE,
    currency: env.CURRENCY,
    vatRate: env.VAT_RATE,
    maxUploadMb: env.MAX_UPLOAD_BYTES / 1024 / 1024,
    paymentsConfigured: !!env.STRIPE_SECRET_KEY,
  };
}
export async function getHealth() {
  await prisma.$queryRaw`SELECT 1`;
  return { ok: true, service: "digital-heroes", database: "connected" };
}
