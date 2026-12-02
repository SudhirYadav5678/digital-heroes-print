import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import * as controller from "./designs.controller";

export const designsRouter = Router();
designsRouter.get("/", requireAuth, controller.listDesigns);
designsRouter.post("/", requireAuth, controller.saveDesign);
designsRouter.delete("/:id", requireAuth, controller.deleteDesign);
