import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import * as controller from "./notifications.controller.js";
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
