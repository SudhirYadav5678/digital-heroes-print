import type { Order } from "@prisma/client";
export const stages = [
  "QUOTE",
  "ORDER",
  "ARTWORK",
  "PROOF",
  "PRODUCTION",
  "COMPLETED",
];
export const pageNumber = (
  value: unknown,
  fallback: number,
  min = 1,
  max = 100,
) => Math.max(min, Math.min(max, Math.floor(Number(value) || fallback)));
export function canDownloadProduction(order: Order) {
  return (
    order.paymentStatus === "PAID" &&
    order.readyForProduction &&
    order.approvedProofVersion === order.activeProofVersion
  );
}
