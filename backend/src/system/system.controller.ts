import type { RequestHandler } from "express";
import { asyncHandler } from "../middleware/async-handler.js";
import * as service from "./system.service.js";

export const getConfig = asyncHandler(async (_req, res) => {
  res.json(service.getPublicConfig());
});

export const getHealth = asyncHandler(async (_req, res) => {
  res.json(await service.getHealth());
});

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "API route not found." });
};
