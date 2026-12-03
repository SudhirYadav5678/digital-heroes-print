import { asyncHandler } from "../middleware/async-handler.js";
import * as service from "./proofs.service.js";

export const submitReview = asyncHandler(async (req, res) => {
  await service.submitReview(String(req.params.id), req.user!, req.body);
  res.json({ ok: true });
});

export const publishRevision = asyncHandler(async (req, res) => {
  await service.publishRevision(String(req.params.id), req.user!, req.body);
  res.status(201).json({ ok: true });
});
