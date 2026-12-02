import Stripe from "stripe";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/error.middleware";
import type { SafeUser } from "../auth/auth.types";
import { ownedOrder } from "../orders/orders.access";
import { notify } from "../notifications/notifications.service";
import type { CheckoutResult, WebhookResult } from "./payments.types";


export const stripe = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY)
  : null;

// Mark an order as paid and notify the user
export async function markPaid(id: string, method: string, paymentId?: string) {
  const changed = await prisma.order.updateMany({
    where: { id, paymentStatus: "UNPAID" },
    data: {
      paymentStatus: "PAID",
      paymentMethod: method,
      paymentIntentId: paymentId || null,
    },
  });

  if (changed.count) {
    const order = await prisma.order.findUniqueOrThrow({ where: { id } });
    await notify(
      order,
      "PAYMENT_RECEIVED",
      "Payment received",
      "Your payment is recorded. Approve your final proof to release production.",
    );
  }
}

// Create a Stripe checkout session for an order
export async function checkout(order: any): Promise<CheckoutResult> {
  if (order.paymentStatus === "PAID")
    throw new AppError("This order is already paid.", 409);

  if (!stripe) {
    if (env.DEMO_MODE) return { demo: true };
    throw new AppError("Checkout is not configured.", 503);
  }

  const price = JSON.parse(order.pricingBreakdownJson);

  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      customer_email: order.customerEmail,
      client_reference_id: order.id,
      metadata: { orderId: order.id },
      payment_intent_data: { metadata: { orderId: order.id } },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: price.currency,
            unit_amount: Math.round(price.total * 100),
            product_data: {
              name: order.productName,
              description: `${order.orderNumber} ? VAT included`,
            },
          },
        },
      ],
      success_url: `${env.APP_URL}/#/orders/${order.id}?payment=success`,
      cancel_url: `${env.APP_URL}/#/orders/${order.id}?payment=cancelled`,
    },
    {
      idempotencyKey: `checkout-${order.id}-${Math.floor(Date.now() / 1800000)}`,
    },
  );

  return { url: session.url };
}


// Create a checkout session for an order
export async function createCheckout(id: string, user: SafeUser) {
  return checkout(await ownedOrder(id, user));
}

// Mark an order as paid in demo mode
export async function payWithDemo(id: string, user: SafeUser) {
  if (!env.DEMO_MODE) throw new AppError("Demo payment is unavailable.", 404);
  const order = await ownedOrder(id, user);
  await markPaid(order.id, "DEMO");
}

// Process a Stripe webhook event
export async function processWebhook(
  rawBody: Buffer,
  signature?: string,
): Promise<WebhookResult> {
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET)
    throw new AppError("Stripe webhook is not configured.", 503);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature || "",
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    throw new AppError("Invalid webhook signature.", 400);
  }
  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object as Stripe.Checkout.Session;
    const id = session.metadata?.orderId;
    if (id && session.payment_status === "paid") {
      const order = await prisma.order.findUnique({ where: { id } });
      if (order) {
        const price = JSON.parse(order.pricingBreakdownJson);
        if (
          session.amount_total !== Math.round(price.total * 100) ||
          session.currency !== price.currency
        )
          throw new AppError("Payment amount mismatch.", 400);
        await markPaid(
          id,
          "STRIPE",
          String(session.payment_intent || session.id),
        );
      }
    }
  }
  return { received: true };
}
