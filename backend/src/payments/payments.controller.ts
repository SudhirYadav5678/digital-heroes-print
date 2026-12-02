import { asyncHandler } from "../middleware/async-handler";
import * as service from "./payments.service";

export const createCheckout = asyncHandler(async (req, res) => {
  res.json(await service.createCheckout(String(req.params.id), req.user!));
});

export const payWithDemo = asyncHandler(async (req, res) => {
  await service.payWithDemo(String(req.params.id), req.user!);
  res.json({ ok: true });
});

export const webhook = asyncHandler(async (req, res) => {
  const signature = req.headers["stripe-signature"];
  res.json(
    await service.processWebhook(
      req.body,
      typeof signature === "string" ? signature : undefined,
    ),
  );
});
