import { Router } from "express";
import { requireRole } from "../middleware/auth.middleware";
import * as controller from "./reports.controller";

export const reportsRouter = Router();
reportsRouter.get("/reports", requireRole("ADMIN"), controller.getReports);
reportsRouter.get(
  "/accounting",
  requireRole("ADMIN"),
  controller.exportAccounting,
);
