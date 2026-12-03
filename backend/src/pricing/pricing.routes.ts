import { Router } from "express";
import * as controller from "./pricing.controller.js";

export const pricingRouter = Router();
pricingRouter.post("/", controller.getPrice);
