import { Router } from "express";
import * as controller from "./pricing.controller";

export const pricingRouter = Router();
pricingRouter.post("/", controller.getPrice);
