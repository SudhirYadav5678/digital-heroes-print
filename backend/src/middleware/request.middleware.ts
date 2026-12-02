import type { RequestHandler } from "express";

export const noStore: RequestHandler = (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
};

export const ensureRequestBody: RequestHandler = (req, _res, next) => {
  req.body ??= {};
  next();
};
