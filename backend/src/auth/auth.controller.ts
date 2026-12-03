import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import * as authService from "./auth.service.js";
import { getRolePermissions } from "./auth.types.js";


// session cookie helper
function setSessionCookie(res: Response, token: string) {
    res.cookie(env.SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.NODE_ENV === "production",
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });
}

// user registration
export async function register(req: Request, res: Response, next: NextFunction) {
    try {
        const result = await authService.registerCustomer({
            email: String(req.body?.email || ""),
            password: String(req.body?.password || ""),
            fullName: String(req.body?.fullName || ""),
            company: req.body?.company ? String(req.body.company) : null,
            phone: req.body?.phone ? String(req.body.phone) : null,
        });
        return res.status(202).json({
            requiresOtp: true,
            expiresInSeconds: result.expiresInSeconds,
        });
    } catch (err) {
        return next(err);
    }
}

export async function verifyRegistrationOtp(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const result = await authService.verifyRegistrationOtp(
            String(req.body?.email || ""),
            String(req.body?.otp || "")
        );
        setSessionCookie(res, result.token);
        return res.status(201).json(result);
    } catch (err) {
        return next(err);
    }
}

// user login
export async function login(req: Request, res: Response, next: NextFunction) {
    try {
        const result = await authService.loginUser({
            email: String(req.body?.email || ""),
            password: String(req.body?.password || ""),
        });
        return res.status(202).json({
            requiresOtp: true,
            expiresInSeconds: result.expiresInSeconds,
        });
    } catch (err) {
        return next(err);
    }
}

export async function verifyLoginOtp(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const result = await authService.verifyLoginOtp(
            String(req.body?.email || ""),
            String(req.body?.otp || "")
        );
        setSessionCookie(res, result.token);
        return res.json(result);
    } catch (err) {
        return next(err);
    }
}

export async function resendOtp(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const result = await authService.resendEmailOtp(
            String(req.body?.email || ""),
            String(req.body?.purpose || "")
        );
        return res.json({
            message: "If verification is pending, a new code has been sent.",
            expiresInSeconds: result.expiresInSeconds,
        });
    } catch (err) {
        return next(err);
    }
}

// user logout
export function logout(_req: Request, res: Response) {
    res.clearCookie(env.SESSION_COOKIE_NAME, { path: "/" });
    return res.json({ ok: true });
}

export function me(req: AuthenticatedRequest, res: Response) {
    if (!req.user) {
        return res.json({
            authenticated: false,
            role: "VISITOR",
            user: null,
            permissions: getRolePermissions("VISITOR"),
        });
    }

    return res.json({
        authenticated: true,
        role: req.user.role,
        user: req.user,
        permissions: getRolePermissions(req.user.role),
    });
}

// update user profile
export async function updateMe(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    try {
        const result = await authService.updateUserProfile(req.user!.id, {
            fullName: req.body?.fullName,
            company: req.body?.company,
            phone: req.body?.phone,
        });
        return res.json(result);
    } catch (err) {
        return next(err);
    }
}