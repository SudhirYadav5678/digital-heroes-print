import type { Prisma } from "@prisma/client";
import type { DesignInput } from "../designer/designer.types.js";

export type OrderWithProofs = Prisma.OrderGetPayload<{
  include: { proofVersions: true };
}>;
export interface CreateOrderInput extends DesignInput {
  quote?: boolean;
  shippingAddress?: Record<string, string>;
  notes?: string;
}
