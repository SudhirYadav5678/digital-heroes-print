import { Router } from "express";
import { requireRole } from "../middleware/auth.middleware";
import * as controller from "./catalog.controller";
export const catalogAdminRouter = Router();
catalogAdminRouter.get(
  "/products",
  requireRole("ADMIN"),
  controller.getAdminProducts,
);
catalogAdminRouter.post(
  "/divisions",
  requireRole("ADMIN"),
  controller.createDivision,
);
