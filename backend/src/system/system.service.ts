import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { validUpiId } from "../payments/upi.utils.js";
export function getPublicConfig() {
  return {
    demo: env.DEMO_MODE,
    currency: env.CURRENCY,
    vatRate: env.VAT_RATE,
    maxUploadMb: env.MAX_UPLOAD_BYTES / 1024 / 1024,
    paymentsConfigured:
      validUpiId(env.UPI_ID) &&
      !!env.UPI_PAYEE_NAME &&
      env.UPI_PAYEE_NAME.length <= 80,
    paymentProvider: "upi",
    paymentMode: "manual",
  };
}
export async function getHealth() {
  await prisma.$queryRaw`SELECT 1`;
  return { ok: true, service: "digital-heroes", database: "connected" };
}
