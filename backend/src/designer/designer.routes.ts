import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import * as controller from "./designer.controller.js";

export const designerRouter = Router();
designerRouter.post("/preview", requireAuth, controller.preview);
