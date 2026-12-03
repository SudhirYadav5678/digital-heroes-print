import { env } from "../config/env.js";
import { AppError } from "../middleware/error.middleware.js";
import { notify } from "../notifications/notifications.service.js";
import { paymentStore } from "./payment.repository.js";
import { createUpiQr, createUpiUri, upiAmount, validUpiId } from "./upi.utils.js";
import type {
  CheckoutResult,
  PaymentActor,
  PaymentOrder,
  PaymentResult,
  PaymentStore,
  UpiSubmission,
  UpiReview,
} from "./payments.types.js";

export interface PaymentDependencies {
  store: PaymentStore;
  payeeId: string;
  payeeName: string;
  demo: boolean;
  qr: (uri: string) => Promise<string>;
  notifyPaid: (order: PaymentOrder) => Promise<unknown>;
  notifyRejected?: (order: PaymentOrder, note: string) => Promise<unknown>;
}
function owned(order: PaymentOrder | null, actor: PaymentActor): PaymentOrder {
  if (!order || (actor.role !== "ADMIN" && order.userId !== actor.id))
    throw new AppError("Order not found.", 404);
  return order;
}
function reference(input: unknown) {
  if (typeof input !== "string")
    throw new AppError("Enter the 12-digit UPI reference number.", 400);
  const value = input.replace(/\s/g, "");
  if (!/^\d{12}$/.test(value))
    throw new AppError("Enter the 12-digit UPI reference number.", 400);
  return value;
}
export function createPaymentService(deps: PaymentDependencies) {
  const configured = () =>
    validUpiId(deps.payeeId) && !!deps.payeeName && deps.payeeName.length <= 80;
  async function checkout(
    id: string,
    actor: PaymentActor,
  ): Promise<CheckoutResult> {
    const order = owned(await deps.store.readOrder(id), actor);
    if (order.paymentStatus === "PAID") return { alreadyPaid: true };
    if (order.paymentStatus !== "UNPAID")
      throw new AppError("This order cannot accept another payment.", 409);
    if (order.paymentMethod === "UPI_PENDING")
      return { pendingReview: true, reference: order.paymentIntentId };
    if (!configured())
      throw new AppError("UPI payments are not configured.", 503);
    const amount = upiAmount(order.pricingBreakdownJson);
    const uri = createUpiUri({
      payeeId: deps.payeeId,
      payeeName: deps.payeeName,
      amount,
      orderId: order.id,
      orderNumber: order.orderNumber,
    });
    return {
      provider: "upi",
      amount,
      currency: "INR",
      payeeId: deps.payeeId,
      payeeName: deps.payeeName,
      uri,
      qrSvg: await deps.qr(uri),
      orderReference: order.orderNumber,
    };
  }
  async function submit(
    id: string,
    actor: PaymentActor,
    input: UpiSubmission,
  ): Promise<PaymentResult> {
    if (!configured())
      throw new AppError("UPI payments are not configured.", 503);
    const value = reference(input?.reference);
    return deps.store.transaction(async (tx) => {
      const order = owned(await tx.findOrder(id), actor);
      const amount = upiAmount(order.pricingBreakdownJson);
      if (order.paymentStatus !== "UNPAID")
        throw new AppError(
          "This order cannot accept a payment submission.",
          409,
        );
      if (order.paymentMethod === "UPI_PENDING") {
        if (order.paymentIntentId === value)
          return { status: "pending_review" as const, reference: value };
        throw new AppError(
          "Your payment reference is already under review. Wait for the studio before submitting another.",
          409,
        );
      }
      if (await tx.referenceInUse(value, id))
        throw new AppError(
          "This payment reference is already linked to another order.",
          409,
        );
      const data = {
        paymentStatus: "UNPAID",
        paymentMethod: "UPI_PENDING",
        paymentIntentId: value,
      };
      if (!(await tx.change(order, data)))
        throw new AppError("Payment state changed. Refresh the order.", 409);
      await tx.audit(actor, "UPI_PAYMENT_SUBMITTED", {
        orderId: id,
        reference: value,
        amount,
        currency: "INR",
        payeeId: deps.payeeId,
      });
      return { status: "pending_review" as const, reference: value };
    });
  }
  async function review(
    id: string,
    actor: PaymentActor,
    input: UpiReview,
  ): Promise<PaymentResult> {
    if (actor.role !== "ADMIN")
      throw new AppError("Administrator access required.", 403);
    const value = reference(input?.reference);
    if (!["CONFIRM", "REJECT"].includes(input?.action))
      throw new AppError("Choose CONFIRM or REJECT.", 400);
    const note = typeof input.note === "string" ? input.note.trim() : "";
    if (note.length > 500 || (input.action === "REJECT" && note.length < 3))
      throw new AppError(
        "Provide a review note of 3–500 characters when rejecting a reference.",
        400,
      );
    if (input.action === "CONFIRM" && input.fundsReceived !== true)
      throw new AppError(
        "Confirm that you checked receipt of the exact amount in your bank or UPI statement.",
        400,
      );
    const result = await deps.store.transaction(async (tx) => {
      const order = await tx.findOrder(id);
      if (!order) throw new AppError("Order not found.", 404);
      const amount = upiAmount(order.pricingBreakdownJson);
      if (
        input.action === "CONFIRM" &&
        order.paymentStatus === "PAID" &&
        order.paymentMethod === "UPI" &&
        order.paymentIntentId === value
      )
        return { order, changed: false, status: "paid" as const };
      if (
        input.action === "REJECT" &&
        order.paymentStatus === "UNPAID" &&
        order.paymentMethod === "UPI_REJECTED" &&
        order.paymentIntentId === value
      )
        return { order, changed: false, status: "rejected" as const };
      if (
        order.paymentStatus !== "UNPAID" ||
        order.paymentMethod !== "UPI_PENDING" ||
        order.paymentIntentId !== value
      )
        throw new AppError(
          "This payment submission changed or is no longer pending. Refresh the order.",
          409,
        );
      const data = {
        paymentStatus: input.action === "CONFIRM" ? "PAID" : "UNPAID",
        paymentMethod: input.action === "CONFIRM" ? "UPI" : "UPI_REJECTED",
        paymentIntentId: value,
      };
      if (!(await tx.change(order, data)))
        throw new AppError("Payment state changed. Refresh the order.", 409);
      await tx.audit(
        actor,
        input.action === "CONFIRM"
          ? "UPI_PAYMENT_CONFIRMED"
          : "UPI_PAYMENT_REJECTED",
        { orderId: id, reference: value, amount, currency: "INR", note },
      );
      return {
        order: { ...order, ...data },
        changed: true,
        status:
          input.action === "CONFIRM"
            ? ("paid" as const)
            : ("rejected" as const),
      };
    });
    if (result.changed && result.status === "paid") {
      try {
        await deps.notifyPaid(result.order);
      } catch {
        console.error("[Payments] Unable to queue payment notification.");
      }
    }
    if (result.changed && result.status === "rejected" && deps.notifyRejected) {
      try {
        await deps.notifyRejected(result.order, note);
      } catch {
        console.error("[Payments] Unable to queue review notification.");
      }
    }
    return { status: result.status, reference: value };
  }
  async function demoPay(id: string, actor: PaymentActor) {
    if (!deps.demo) throw new AppError("Demo payment is unavailable.", 404);
    await deps.store.transaction(async (tx) => {
      const order = owned(await tx.findOrder(id), actor);
      if (order.paymentStatus !== "UNPAID")
        throw new AppError("This order cannot accept another payment.", 409);
      if (
        !(await tx.change(order, {
          paymentStatus: "PAID",
          paymentMethod: "DEMO",
          paymentIntentId: null,
        }))
      )
        throw new AppError("Payment state changed.", 409);
      await tx.audit(actor, "DEMO_PAYMENT_CONFIRMED", { orderId: id });
    });
  }
  return { checkout, submit, review, demoPay };
}
const service = createPaymentService({
  store: paymentStore,
  payeeId: env.UPI_ID,
  payeeName: env.UPI_PAYEE_NAME,
  demo: env.DEMO_MODE,
  qr: createUpiQr,
  notifyPaid: (order) =>
    notify(
      order,
      "PAYMENT_RECEIVED",
      "Payment received",
      "Your UPI payment has been verified by the studio. Approve your final proof to release production.",
    ),
  notifyRejected: (order, note) =>
    notify(
      order,
      "UPI_PAYMENT_REJECTED",
      "UPI reference needs correction",
      note,
    ),
});
export const createCheckout = service.checkout;
export const submitPayment = service.submit;
export const reviewPayment = service.review;
export const payWithDemo = service.demoPay;
