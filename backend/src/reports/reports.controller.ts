import { asyncHandler } from "../middleware/async-handler.js";
import * as service from "./reports.service.js";
import { sendDownload } from "../middleware/download.response.js";

export const getReports = asyncHandler(async (_req, res) => {
  res.json(await service.getReports());
});

export const exportAccounting = asyncHandler(async (_req, res) => {
  sendDownload(res, await service.exportAccounting());
});
