import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import * as controller from "./uploads.controller.js";

export const uploadsRouter = Router();
uploadsRouter.post("/", requireAuth, controller.createUpload);
uploadsRouter.post("/images", requireAuth, controller.createImageUpload);
uploadsRouter.post("/csv", requireAuth, controller.createCsvUpload);
uploadsRouter.get("/:id", requireAuth, controller.getUpload);
