import { asyncHandler } from "../middleware/async-handler";
import * as service from "./invoices.service";
import { sendDownload } from "../middleware/download.response";

export const downloadInvoice = asyncHandler(async (req, res) => {
  sendDownload(res, await service.getInvoice(String(req.params.id), req.user!));
});
