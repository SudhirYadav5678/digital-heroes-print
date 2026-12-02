import { asyncHandler } from "../middleware/async-handler";
import * as service from "./designer.service";

export const preview = asyncHandler(async (req, res) => {
  res.json(await service.previewDesign(req.user!, req.body));
});
