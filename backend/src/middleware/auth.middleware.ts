import type { NextFunction, Request, Response } from "express";
import { toSafeUser, type SafeUser, type UserRole } from "../auth/auth.types";
import { verifyAuthToken } from "../auth/auth.service";
import { env } from "../config/env";
import { prisma } from "../config/prisma";

export interface AuthenticatedRequest extends Request {
    user?: SafeUser | null;
}

function extractToken(req: Request): string | null {
    const cookieToken = req.cookies?.[env.SESSION_COOKIE_NAME];
    if (typeof cookieToken === "string" && cookieToken.length > 0) {
        return cookieToken;
    }
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
        return authHeader.slice(7).trim();
    }
    return null;
}

export async function optionalAuth(
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
) {
    try {
        const token = extractToken(req);
        if (!token) {
            req.user = null;
            return next();
        }

        const payload = verifyAuthToken(token);
        if (!payload) {
            req.user = null;
            return next();
        }

        const user = await prisma.user.findUnique({ where: { id: payload.sub } });
        if (!user || !user.isActive) {
            req.user = null;
            return next();
        }

        req.user = toSafeUser(user);
        return next();
    } catch (err) {
        return next(err);
    }
}

export async function requireAuth(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    await optionalAuth(req, res, (err?: unknown) => {
        if (err) return next(err);
        if (!req.user) {
            return res.status(401).json({
                error: "Authentication required. Please sign in or register.",
                role: "VISITOR",
            });
        }
        return next();
    });
}

export function requireRole(...allowedRoles: UserRole[]) {
    return async (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction
    ) => {
        await requireAuth(req, res, (err?: unknown) => {
            if (err) return next(err);
            if (!req.user) return;
            if (!allowedRoles.includes(req.user.role)) {
                return res.status(403).json({
                    error: `Access denied. Required role: ${allowedRoles.join(" or ")}.`,
                    currentRole: req.user.role,
                });
            }
            return next();
        });
    };
}