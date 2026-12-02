import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import * as controller from "./designer.controller";

export const designerRouter = Router();
designerRouter.post("/preview", requireAuth, controller.preview);
