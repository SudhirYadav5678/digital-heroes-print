import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import * as controller from "./invoices.controller.js";

export const invoicesRouter = Router();
invoicesRouter.get("/:id/invoice", requireAuth, controller.downloadInvoice);
