import { asyncHandler } from "../middleware/async-handler.js";
import * as service from "./designs.service.js";

export const listDesigns = asyncHandler(async (req, res) => {
  res.json(await service.listDesigns(req.user!));
});

export const saveDesign = asyncHandler(async (req, res) => {
  res.status(201).json(await service.saveDesign(req.user!, req.body));
});

export const deleteDesign = asyncHandler(async (req, res) => {
  await service.deleteDesign(String(req.params.id), req.user!);
  res.json({ ok: true });
});
