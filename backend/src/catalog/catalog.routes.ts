import { Router } from "express";
import { requireRole } from "../middleware/auth.middleware.js";
import * as catalogController from "./catalog.controller.js";

export const catalogRouter = Router();

// Public Visitor / Customer / Admin read endpoints
catalogRouter.get("/", catalogController.getCatalog);
catalogRouter.get("/divisions", catalogController.getDivisions);
catalogRouter.get("/products/:slug", catalogController.getProduct);

// Admin-only parameter product management
catalogRouter.post(
  "/admin/products",
  requireRole("ADMIN"),
  catalogController.createProduct
);
catalogRouter.patch(
  "/admin/products/:id",
  requireRole("ADMIN"),
  catalogController.patchProduct
);
