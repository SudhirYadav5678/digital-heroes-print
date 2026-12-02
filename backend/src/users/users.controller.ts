import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../auth/auth.types";
import type { AuthenticatedRequest } from "../middleware/auth.middleware";
import * as usersService from "./users.service";

export async function getUsers(
    _req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const users = await usersService.listAllUsers();
        return res.json({ users });
    } catch (err) {
        return next(err);
    }
}

export async function patchUser(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    try {
        const user = await usersService.updateUserByAdmin(
            req.user!.id,
            req.user!.email,
            String(req.params.id),
            {
                isActive: req.body?.isActive,
                role: req.body?.role as UserRole | undefined,
            }
        );
        return res.json({ user });
    } catch (err) {
        return next(err);
    }
}

export async function getAuthEvents(
    _req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const events = await usersService.listAuthEvents();
        return res.json({ events });
    } catch (err) {
        return next(err);
    }
}