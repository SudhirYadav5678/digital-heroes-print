import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import * as controller from "./payments.controller.js";
export const paymentsRouter = Router();
export const adminPaymentsRouter = Router();
paymentsRouter.post("/:id/checkout", requireAuth, controller.createCheckout);
paymentsRouter.post(
  "/:id/payments/upi/submit",
  requireAuth,
  controller.submitPayment,
);
paymentsRouter.post("/:id/demo-pay", requireAuth, controller.payWithDemo);
adminPaymentsRouter.post(
  "/:id/payments/upi/review",
  requireRole("ADMIN"),
  controller.reviewPayment,
);
