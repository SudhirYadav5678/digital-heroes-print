import { asyncHandler } from "../middleware/async-handler";
import * as service from "./reports.service";
import { sendDownload } from "../middleware/download.response";

export const getReports = asyncHandler(async (_req, res) => {
  res.json(await service.getReports());
});

export const exportAccounting = asyncHandler(async (_req, res) => {
  sendDownload(res, await service.exportAccounting());
});
