import { asyncHandler } from "../middleware/async-handler.js";
import * as service from "./invoices.service.js";
import { sendDownload } from "../middleware/download.response.js";

export const downloadInvoice = asyncHandler(async (req, res) => {
  sendDownload(res, await service.getInvoice(String(req.params.id), req.user!));
});
