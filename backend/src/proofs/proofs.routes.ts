import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import * as controller from "./proofs.controller.js";
export const customerProofsRouter = Router();
export const adminProofsRouter = Router();
customerProofsRouter.post(
  "/:id/proof/review",
  requireAuth,
  controller.submitReview,
);
adminProofsRouter.post(
  "/:id/revisions",
  requireRole("ADMIN"),
  controller.publishRevision,
);
