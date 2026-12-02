import { Router, raw } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import * as controller from "./payments.controller";
export const paymentsRouter = Router();
export const paymentWebhookRouter = Router();

// This router is mounted before JSON parsing in api.routes.ts; Stripe needs the original request bytes.
paymentWebhookRouter.post(
  "/webhook",
  raw({ type: "application/json", limit: "1mb" }),
  controller.webhook,
);
paymentsRouter.post("/:id/checkout", requireAuth, controller.createCheckout);
paymentsRouter.post("/:id/demo-pay", requireAuth, controller.payWithDemo);
