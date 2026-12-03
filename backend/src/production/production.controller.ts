import { asyncHandler } from "../middleware/async-handler.js";
import * as service from "./production.service.js";
import { sendDownload } from "../middleware/download.response.js";

export const listJobs = asyncHandler(async (req, res) => {
  res.json(await service.listJobs(req.query));
});

export const generateFiles = asyncHandler(async (req, res) => {
  res.json(await service.generateFiles(String(req.params.id), req.user!));
});

export const updateStatus = asyncHandler(async (req, res) => {
  res.json(
    await service.updateStatus(
      String(req.params.id),
      req.user!,
      req.body.status,
    ),
  );
});

export const downloadFiles = asyncHandler(async (req, res) => {
  const name = req.query.name ? String(req.query.name) : undefined;
  sendDownload(
    res,
    await service.downloadFiles(String(req.params.id), req.user!, name),
  );
});
