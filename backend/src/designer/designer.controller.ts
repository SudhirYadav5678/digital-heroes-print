import { asyncHandler } from "../middleware/async-handler.js";
import * as service from "./designer.service.js";

export const preview = asyncHandler(async (req, res) => {
  res.json(await service.previewDesign(req.user!, req.body));
});
