import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import * as controller from "./orders.controller";

export const ordersRouter = Router();
ordersRouter.get("/", requireAuth, controller.listOrders);
ordersRouter.post("/", requireAuth, controller.createOrder);
ordersRouter.get("/:id", requireAuth, controller.getOrder);
ordersRouter.post("/:id/reorder", requireAuth, controller.reorder);
