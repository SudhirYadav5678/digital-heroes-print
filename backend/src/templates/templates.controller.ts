import { asyncHandler } from "../middleware/async-handler.js";
import * as service from "./templates.service.js";

export const createTemplate = asyncHandler(async (req, res) => {
  res.status(201).json({ template: await service.createTemplate(req.body) });
});

export const deleteTemplate = asyncHandler(async (req, res) => {
  await service.deleteTemplate(String(req.params.id));
  res.json({ ok: true });
});
