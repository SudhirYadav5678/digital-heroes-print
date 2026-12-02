import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import * as controller from "./invoices.controller";

export const invoicesRouter = Router();
invoicesRouter.get("/:id/invoice", requireAuth, controller.downloadInvoice);
