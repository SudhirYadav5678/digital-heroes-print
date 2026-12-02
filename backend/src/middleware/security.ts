import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env";
export function securityHeaders(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://checkout.stripe.com; frame-ancestors 'self'",
  );
  if (env.NODE_ENV === "production")
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  next();
}
export function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; until: number }>();
  let calls = 0;
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (++calls % 100 === 0)
      for (const [k, v] of hits) if (v.until < now) hits.delete(k);
    const key = req.ip || "unknown",
      entry = hits.get(key);
    if (!entry || entry.until < now) {
      hits.set(key, { count: 1, until: now + windowMs });
      return next();
    }
    if (++entry.count > max) {
      res.setHeader("Retry-After", Math.ceil((entry.until - now) / 1000));
      return res
        .status(429)
        .json({ error: "Too many requests. Please try again shortly." });
    }
    next();
  };
}
