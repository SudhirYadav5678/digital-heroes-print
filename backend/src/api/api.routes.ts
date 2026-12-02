import { Router, json } from "express";
import cookieParser from "cookie-parser";
import { authRouter } from "../auth/auth.routes";
import { usersRouter } from "../users/users.routes";
import { catalogRouter } from "../catalog/catalog.routes";
import { catalogAdminRouter } from "../catalog/catalog.admin.routes";
import { pricingRouter } from "../pricing/pricing.routes";
import { designerRouter } from "../designer/designer.routes";
import { uploadsRouter } from "../uploads/uploads.routes";
import { designsRouter } from "../designs/designs.routes";
import { ordersRouter } from "../orders/orders.routes";
import { invoicesRouter } from "../invoices/invoices.routes";
import {
  customerProofsRouter,
  adminProofsRouter,
} from "../proofs/proofs.routes";
import {
  paymentsRouter,
  paymentWebhookRouter,
} from "../payments/payments.routes";
import { productionRouter } from "../production/production.routes";
import { reportsRouter } from "../reports/reports.routes";
import {
  customerNotificationsRouter,
  adminNotificationsRouter,
} from "../notifications/notifications.routes";
import { templatesRouter } from "../templates/templates.routes";
import {
  publicGalleryRouter,
  adminGalleryRouter,
} from "../gallery/gallery.routes";
import { systemRouter } from "../system/system.routes";
import { notFound } from "../system/system.controller";
import { rateLimit } from "../middleware/security";
import { ensureRequestBody } from "../middleware/request.middleware";

export const apiRouter = Router();
const v1 = Router();

// Signature verification must receive raw bytes, before the JSON parser below.
v1.use("/payments", paymentWebhookRouter);
v1.use(json({ limit: "20mb" }));
v1.use(cookieParser());
v1.use(ensureRequestBody);

// Public endpoints and authentication.
v1.use("/", systemRouter);
v1.use("/auth", rateLimit(40, 15 * 60 * 1000), authRouter);
v1.use("/catalog", catalogRouter);
v1.use("/catalog/gallery", publicGalleryRouter);
v1.use("/pricing", pricingRouter);

// Customer features; each feature router declares its authentication requirements.
v1.use("/uploads", uploadsRouter);
v1.use("/designer", designerRouter);
v1.use("/designs", designsRouter);
v1.use("/orders", ordersRouter);
v1.use("/orders", paymentsRouter);
v1.use("/orders", customerProofsRouter);
v1.use("/orders", invoicesRouter);
v1.use("/notifications", customerNotificationsRouter);

// Studio administration; each endpoint enforces ADMIN access.
v1.use("/admin", usersRouter);
v1.use("/admin", productionRouter);
v1.use("/admin", reportsRouter);
v1.use("/admin/orders", adminProofsRouter);
v1.use("/admin/notifications", adminNotificationsRouter);
v1.use("/admin/catalog", catalogAdminRouter);
v1.use("/admin/catalog/templates", templatesRouter);
v1.use("/admin/catalog/gallery", adminGalleryRouter);

apiRouter.use("/v1", v1);
apiRouter.use(notFound);
