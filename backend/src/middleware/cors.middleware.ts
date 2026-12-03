import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";
export function corsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const origin = req.headers.origin;
  const allowed = env.CORS_ORIGIN.split(",").map((x) => x.trim());
  if (origin && allowed.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Credentials", "true");
  }
  if (
    origin &&
    !allowed.includes(origin) &&
    !["GET", "HEAD", "OPTIONS"].includes(req.method)
  )
    return res.status(403).json({ error: "Request origin is not allowed." });
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,PATCH,DELETE,OPTIONS",
  );
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
}
