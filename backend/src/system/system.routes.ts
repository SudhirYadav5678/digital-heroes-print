import { Router } from "express";
import * as controller from "./system.controller.js";

export const systemRouter = Router();
systemRouter.get("/config", controller.getConfig);
systemRouter.get("/health", controller.getHealth);
