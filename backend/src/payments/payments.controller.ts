import { asyncHandler } from "../middleware/async-handler.js";
import * as service from "./payments.service.js";
export const createCheckout = asyncHandler(async (req, res) => {
  res.json(await service.createCheckout(String(req.params.id), req.user!));
});
export const submitPayment = asyncHandler(async (req, res) => {
  res.json(
    await service.submitPayment(String(req.params.id), req.user!, req.body),
  );
});
export const reviewPayment = asyncHandler(async (req, res) => {
  res.json(
    await service.reviewPayment(String(req.params.id), req.user!, req.body),
  );
});
export const payWithDemo = asyncHandler(async (req, res) => {
  await service.payWithDemo(String(req.params.id), req.user!);
  res.json({ ok: true });
});
