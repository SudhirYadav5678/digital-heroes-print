import { asyncHandler } from "../middleware/async-handler.js";
import { safeName } from "../utils/file.utils.js";
import * as service from "./uploads.service.js";

export const createUpload = asyncHandler(async (req, res) => {
  res.status(201).json(await service.createUpload(req.user!, req.body));
});
export const createImageUpload = asyncHandler(async (req, res) => {
  res.status(201).json(await service.createImageUpload(req.user!, req.body));
});
export const createCsvUpload = asyncHandler(async (req, res) => {
  res.status(201).json(await service.createCsvUpload(req.user!, req.body));
});
export const getUpload = asyncHandler(async (req, res) => {
  const file = await service.getUpload(String(req.params.id), req.user!);
  if (file.mime === "text/csv") {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeName(file.name.replace(/\.csv$/i, ""))}.csv"`,
    );
  } else res.setHeader("Cache-Control", "private, max-age=300");
  res.type(file.mime).send(file.data);
});
