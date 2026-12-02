import { Router } from "express";
import { requireRole } from "../middleware/auth.middleware";
import * as controller from "./production.controller";

export const productionRouter = Router();
productionRouter.get("/jobs", requireRole("ADMIN"), controller.listJobs);
productionRouter.post(
  "/orders/:id/generate",
  requireRole("ADMIN"),
  controller.generateFiles,
);
productionRouter.patch(
  "/orders/:id/status",
  requireRole("ADMIN"),
  controller.updateStatus,
);
productionRouter.get(
  "/orders/:id/files",
  requireRole("ADMIN"),
  controller.downloadFiles,
);
