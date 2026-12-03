import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";
import type { PaymentStore } from "./payments.types.js";

export const paymentStore: PaymentStore = {
  readOrder: (id) => prisma.order.findUnique({ where: { id } }),
  transaction: async (operation) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await prisma.$transaction(
          async (tx) =>
            operation({
              findOrder: (id) => tx.order.findUnique({ where: { id } }),
              referenceInUse: async (reference, exceptId) =>
                !!(await tx.order.findFirst({
                  where: {
                    id: { not: exceptId },
                    paymentIntentId: reference,
                    OR: [
                      { paymentMethod: "UPI_PENDING" },
                      {
                        paymentMethod: "UPI",
                        paymentStatus: { in: ["PAID", "REFUNDED"] },
                      },
                    ],
                  },
                  select: { id: true },
                })),
              change: async (expected, data) =>
                (
                  await tx.order.updateMany({
                    where: {
                      id: expected.id,
                      paymentStatus: expected.paymentStatus,
                      paymentMethod: expected.paymentMethod,
                      paymentIntentId: expected.paymentIntentId,
                      pricingBreakdownJson: expected.pricingBreakdownJson,
                    },
                    data,
                  })
                ).count === 1,
              audit: async (actor, event, detail) => {
                await tx.authEvent.create({
                  data: {
                    userId: actor.id,
                    email: actor.email,
                    eventType: event,
                    detail: JSON.stringify(detail),
                  },
                });
              },
            }),
          {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            maxWait: 5000,
            timeout: 15000,
          },
        );
      } catch (error) {
        if ((error as { code?: string }).code !== "P2034") throw error;
        if (attempt === 2)
          throw new AppError(
            "Another payment update is in progress. Refresh the order and try again.",
            409,
          );
      }
    }
    throw new AppError("Unable to update payment.", 503);
  },
};
