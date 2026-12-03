import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode = 500,
  ) {
    super(message);
  }
}
export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  if (res.headersSent) return next(err);
  // Download handlers may select an image/PDF type before storage fails.
  res.removeHeader("Content-Disposition");
  res.type("application/json");
  if (err instanceof AppError)
    return res.status(err.statusCode).json({ error: err.message });
  if (err?.type === "entity.too.large")
    return res
      .status(413)
      .json({ error: "Upload is too large. Maximum request size is 20 MB." });
  if (err?.type === "entity.parse.failed")
    return res.status(400).json({ error: "Invalid JSON request." });
  if (err?.code === "P2002")
    return res.status(409).json({ error: "This record already exists." });
  if (err?.code === "P2025")
    return res.status(404).json({ error: "Record not found." });
  console.error("[API]", err);
  return res.status(500).json({
    error:
      env.NODE_ENV === "production"
        ? "An unexpected error occurred. Please try again."
        : err instanceof Error
          ? err.message
          : "Unexpected error",
  });
}
