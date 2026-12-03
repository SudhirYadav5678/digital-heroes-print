import { Router } from "express";
import { requireRole } from "../middleware/auth.middleware.js";
import * as controller from "./catalog.controller.js";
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
