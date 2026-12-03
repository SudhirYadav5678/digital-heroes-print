import { Router } from "express";
import { requireRole } from "../middleware/auth.middleware.js";
import * as controller from "./templates.controller.js";

export const templatesRouter = Router();
templatesRouter.post("/", requireRole("ADMIN"), controller.createTemplate);
templatesRouter.delete("/:id", requireRole("ADMIN"), controller.deleteTemplate);
