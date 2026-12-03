import type { Response } from "express";
import type { Download } from "../utils/download.types.js";
export function sendDownload(res: Response, download: Download) {
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${download.filename}"`,
  );
  return res.type(download.mime).send(download.data);
}
