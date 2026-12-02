import { asyncHandler } from "../middleware/async-handler";
import * as service from "./notifications.service";

export const getCustomerNotifications = asyncHandler(async (req, res) => {
  res.json({
    notifications: await service.getCustomerNotifications(req.user!.email),
  });
});

export const getAdminNotifications = asyncHandler(async (_req, res) => {
  res.json({ notifications: await service.getAdminNotifications() });
});
