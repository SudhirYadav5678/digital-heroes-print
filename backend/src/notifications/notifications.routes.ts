import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware";
import * as controller from "./notifications.controller";
export const customerNotificationsRouter = Router();
export const adminNotificationsRouter = Router();
customerNotificationsRouter.get(
  "/",
  requireAuth,
  controller.getCustomerNotifications,
);
adminNotificationsRouter.get(
  "/",
  requireRole("ADMIN"),
  controller.getAdminNotifications,
);
