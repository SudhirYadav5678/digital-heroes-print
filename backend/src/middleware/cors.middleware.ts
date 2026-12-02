import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";

export function corsMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const origin = req.headers.origin;
    if (origin && (env.CORS_ORIGIN === "*" || origin === env.CORS_ORIGIN)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
    }
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader(
        "Access-Control-Allow-Methods",
        "GET,POST,PATCH,PUT,DELETE,OPTIONS"
    );
    res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization"
    );

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }
    return next();
}