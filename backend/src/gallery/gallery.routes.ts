import { Router } from "express";
import { requireRole } from "../middleware/auth.middleware";
import * as controller from "./gallery.controller";


export const publicGalleryRouter = Router();
export const adminGalleryRouter = Router();

publicGalleryRouter.get("/:id/image", controller.getImage);
adminGalleryRouter.post("/", requireRole("ADMIN"), controller.createItem);
adminGalleryRouter.delete("/:id", requireRole("ADMIN"), controller.deleteItem);
