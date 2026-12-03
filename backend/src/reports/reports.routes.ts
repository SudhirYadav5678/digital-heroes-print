import { Router } from "express";
import { requireRole } from "../middleware/auth.middleware.js";
import * as controller from "./reports.controller.js";

export const reportsRouter = Router();
reportsRouter.get("/reports", requireRole("ADMIN"), controller.getReports);
reportsRouter.get(
  "/accounting",
  requireRole("ADMIN"),
  controller.exportAccounting,
);
