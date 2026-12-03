import { asyncHandler } from "../middleware/async-handler.js";
import * as service from "./pricing.service.js";

export const getPrice = asyncHandler(async (req, res) => {
  res.json(
    await service.getPrice(
      String(req.body.productId || ""),
      req.body.configuration,
    ),
  );
});
