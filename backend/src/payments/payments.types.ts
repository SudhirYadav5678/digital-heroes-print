import type { Order } from "@prisma/client";
export type PaymentActor = {
  id: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
};
export type PaymentOrder = Pick<
  Order,
  | "id"
  | "userId"
  | "orderNumber"
  | "customerEmail"
  | "customerName"
  | "pricingBreakdownJson"
  | "paymentStatus"
  | "paymentMethod"
  | "paymentIntentId"
>;
export type PaymentUpdate = Pick<
  Order,
  "paymentStatus" | "paymentMethod" | "paymentIntentId"
>;
export interface PaymentTransaction {
  findOrder(id: string): Promise<PaymentOrder | null>;
  referenceInUse(reference: string, exceptId: string): Promise<boolean>;
  change(expected: PaymentOrder, data: PaymentUpdate): Promise<boolean>;
  audit(
    actor: PaymentActor,
    event: string,
    detail: Record<string, unknown>,
  ): Promise<void>;
}
export interface PaymentStore {
  readOrder(id: string): Promise<PaymentOrder | null>;
  transaction<T>(operation: (tx: PaymentTransaction) => Promise<T>): Promise<T>;
}
export type CheckoutResult =
  | { alreadyPaid: true }
  | { pendingReview: true; reference: string | null }
  | {
      provider: "upi";
      amount: number;
      currency: "INR";
      payeeId: string;
      payeeName: string;
      uri: string;
      qrSvg: string;
      orderReference: string;
    };
export interface UpiSubmission {
  reference: string;
}
export interface UpiReview {
  reference: string;
  action: "CONFIRM" | "REJECT";
  fundsReceived?: boolean;
  note?: string;
}
export interface PaymentResult {
  status: "pending_review" | "paid" | "rejected";
  reference: string | null;
}
