import { Router, json } from "express";
import cookieParser from "cookie-parser";
import { authRouter } from "../auth/auth.routes.js";
import { usersRouter } from "../users/users.routes.js";
import { catalogRouter } from "../catalog/catalog.routes.js";
import { catalogAdminRouter } from "../catalog/catalog.admin.routes.js";
import { pricingRouter } from "../pricing/pricing.routes.js";
import { designerRouter } from "../designer/designer.routes.js";
import { uploadsRouter } from "../uploads/uploads.routes.js";
import { designsRouter } from "../designs/designs.routes.js";
import { ordersRouter } from "../orders/orders.routes.js";
import { invoicesRouter } from "../invoices/invoices.routes.js";
import {
  customerProofsRouter,
  adminProofsRouter,
} from "../proofs/proofs.routes.js";
import {
  paymentsRouter,
  adminPaymentsRouter,
} from "../payments/payments.routes.js";
import { productionRouter } from "../production/production.routes.js";
import { reportsRouter } from "../reports/reports.routes.js";
import {
  customerNotificationsRouter,
  adminNotificationsRouter,
} from "../notifications/notifications.routes.js";
import { templatesRouter } from "../templates/templates.routes.js";
import {
  publicGalleryRouter,
  adminGalleryRouter,
} from "../gallery/gallery.routes.js";
import { systemRouter } from "../system/system.routes.js";
import { notFound } from "../system/system.controller.js";
import { rateLimit } from "../middleware/security.js";
import { ensureRequestBody } from "../middleware/request.middleware.js";

export const apiRouter = Router();
const v1 = Router();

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
v1.use("/admin/orders", adminPaymentsRouter);
v1.use("/admin/notifications", adminNotificationsRouter);
v1.use("/admin/catalog", catalogAdminRouter);
v1.use("/admin/catalog/templates", templatesRouter);
v1.use("/admin/catalog/gallery", adminGalleryRouter);

apiRouter.use("/v1", v1);
apiRouter.use(notFound);
