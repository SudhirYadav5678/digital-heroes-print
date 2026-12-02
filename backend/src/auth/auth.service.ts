import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/error.middleware";
import {
    getRolePermissions,
    toSafeUser,
    type AuthTokenPayload,
    type LoginInput,
    type RegisterInput,
    type UpdateProfileInput,
    type UserRole,
} from "./auth.types";

export function signAuthToken(payload: AuthTokenPayload): string {
    return jwt.sign(payload, env.JWT_SECRET, {
        expiresIn: "7d",
        issuer: "digital-heroes-w2p",
    });
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
    try {
        const decoded = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
        if (!decoded?.sub || !decoded?.email || !decoded?.role) return null;
        return decoded;
    } catch {
        return null;
    }
}

export async function registerCustomer(input: RegisterInput) {
    const email = input.email.trim().toLowerCase();
    const fullName = input.fullName.trim();
    const company = input.company?.trim() || null;
    const phone = input.phone?.trim() || null;

    if (!email || !email.includes("@")) {
        throw new AppError("A valid email address is required.", 400);
    }
    if (!input.password || input.password.length < 6) {
        throw new AppError("Password must be at least 6 characters long.", 400);
    }
    if (!fullName) {
        throw new AppError("Full name is required.", 400);
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        throw new AppError("An account with this email already exists.", 409);
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    const user = await prisma.$transaction(async (tx) => {
        let organizationId: string | null = null;
        if (company) {
            const org = await tx.organization.create({
                data: {
                    name: company,
                    billingEmail: email,
                },
            });
            organizationId = org.id;
        }

        const created = await tx.user.create({
            data: {
                email,
                passwordHash,
                fullName,
                role: "CUSTOMER",
                company,
                phone,
                organizationId,
                lastLoginAt: new Date(),
            },
        });

        await tx.authEvent.create({
            data: {
                userId: created.id,
                email: created.email,
                eventType: "REGISTER",
                detail: `Customer registered${company ? ` (${company})` : ""}`,
            },
        });

        return created;
    });

    const token = signAuthToken({
        sub: user.id,
        email: user.email,
        role: user.role as UserRole,
        fullName: user.fullName,
    });

    return {
        user: toSafeUser(user),
        token,
        permissions: getRolePermissions(user.role as UserRole),
    };
}

export async function loginUser(input: LoginInput) {
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (!email || !password) {
        throw new AppError("Email and password are required.", 400);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
        await prisma.authEvent.create({
            data: {
                email,
                eventType: "LOGIN_FAILED",
                detail: !user ? "Unknown account" : "Account suspended",
            },
        });
        throw new AppError("Invalid email or password.", 401);
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
        await prisma.authEvent.create({
            data: {
                userId: user.id,
                email,
                eventType: "LOGIN_FAILED",
                detail: "Incorrect password",
            },
        });
        throw new AppError("Invalid email or password.", 401);
    }

    const updated = await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
    });

    await prisma.authEvent.create({
        data: {
            userId: updated.id,
            email: updated.email,
            eventType: "LOGIN_SUCCESS",
            detail: `Signed in as ${updated.role}`,
        },
    });

    const token = signAuthToken({
        sub: updated.id,
        email: updated.email,
        role: updated.role as UserRole,
        fullName: updated.fullName,
    });

    return {
        user: toSafeUser(updated),
        token,
        permissions: getRolePermissions(updated.role as UserRole),
    };
}

export async function updateUserProfile(
    userId: string,
    input: UpdateProfileInput
) {
    const updates: {
        fullName?: string;
        company?: string | null;
        phone?: string | null;
    } = {};

    if (typeof input.fullName === "string" && input.fullName.trim()) {
        updates.fullName = input.fullName.trim();
    }
    if (typeof input.company === "string") {
        updates.company = input.company.trim() || null;
    }
    if (typeof input.phone === "string") {
        updates.phone = input.phone.trim() || null;
    }

    const updated = await prisma.user.update({
        where: { id: userId },
        data: updates,
    });

    await prisma.authEvent.create({
        data: {
            userId: updated.id,
            email: updated.email,
            eventType: "PROFILE_UPDATED",
            detail: "User updated profile details",
        },
    });

    return {
        user: toSafeUser(updated),
        permissions: getRolePermissions(updated.role as UserRole),
    };
}