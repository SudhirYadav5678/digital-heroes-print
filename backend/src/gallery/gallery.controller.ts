import { asyncHandler } from "../middleware/async-handler";
import * as service from "./gallery.service";

export const getImage = asyncHandler(async (req, res) => {
  res.type("png").send(await service.getGalleryImage(String(req.params.id)));
});

export const createItem = asyncHandler(async (req, res) => {
  res
    .status(201)
    .json({ item: await service.createGalleryItem(req.user!, req.body) });
});

export const deleteItem = asyncHandler(async (req, res) => {
  await service.deleteGalleryItem(String(req.params.id));
  res.json({ ok: true });
});
