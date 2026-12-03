import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";
import { sendEmailOtp } from "./email.service.js";
import {
    generateOtp,
    hashOtp,
    OTP_EXPIRY_MS,
    OTP_MAX_ATTEMPTS,
    OTP_MAX_SENDS_PER_WINDOW,
    OTP_RESEND_INTERVAL_MS,
    OTP_SEND_WINDOW_MS,
    verifyOtpHash,
} from "./otp.utils.js";
import {
    getRolePermissions,
    toSafeUser,
    type AuthTokenPayload,
    type LoginInput,
    type RegisterInput,
    type UpdateProfileInput,
    type UserRole,
} from "./auth.types.js";

type OtpPurpose = "REGISTER" | "LOGIN";

interface RegisterOtpPayload {
    passwordHash: string;
    fullName: string;
    company: string | null;
    phone: string | null;
}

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

function createAuthResult(user: Parameters<typeof toSafeUser>[0]) {
    const role = user.role as UserRole;
    const token = signAuthToken({
        sub: user.id,
        email: user.email,
        role,
        fullName: user.fullName,
    });

    return {
        user: toSafeUser(user),
        token,
        permissions: getRolePermissions(role),
    };
}

async function issueEmailOtp(input: {
    email: string;
    purpose: OtpPurpose;
    userId?: string | null;
    registrationData?: string | null;
}) {
    const now = new Date();
    const previous = await prisma.emailOtp.findUnique({
        where: {
            email_purpose: {
                email: input.email,
                purpose: input.purpose,
            },
        },
    });

    if (previous) {
        if (now.getTime() - previous.sentAt.getTime() < OTP_RESEND_INTERVAL_MS) {
            throw new AppError("Please wait before requesting another code.", 429);
        }

        const withinSendWindow =
            now.getTime() - previous.windowStartedAt.getTime() < OTP_SEND_WINDOW_MS;
        if (withinSendWindow && previous.sendCount >= OTP_MAX_SENDS_PER_WINDOW) {
            throw new AppError(
                "Too many verification codes requested. Try again later.",
                429
            );
        }
    }

    const otp = generateOtp();
    const codeHash = hashOtp(otp);
    const withinSendWindow =
        previous &&
        now.getTime() - previous.windowStartedAt.getTime() < OTP_SEND_WINDOW_MS;
    const windowStartedAt = withinSendWindow
        ? previous.windowStartedAt
        : now;
    const challenge = await prisma.emailOtp.upsert({
        where: {
            email_purpose: {
                email: input.email,
                purpose: input.purpose,
            },
        },
        create: {
            email: input.email,
            purpose: input.purpose,
            codeHash,
            userId: input.userId || null,
            registrationData: input.registrationData || null,
            attempts: 0,
            expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
            sentAt: now,
            windowStartedAt: now,
            sendCount: 1,
        },
        update: {
            codeHash,
            userId: input.userId || null,
            registrationData: input.registrationData || null,
            attempts: 0,
            expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
            sentAt: now,
            windowStartedAt,
            sendCount: withinSendWindow ? (previous?.sendCount || 0) + 1 : 1,
        },
    });

    try {
        await sendEmailOtp(input.email, otp);
    } catch (error) {
        await prisma.emailOtp.deleteMany({
            where: { id: challenge.id, codeHash },
        });
        throw error;
    }

    return { expiresInSeconds: OTP_EXPIRY_MS / 1000 };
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
    return issueEmailOtp({
        email,
        purpose: "REGISTER",
        registrationData: JSON.stringify({
            passwordHash,
            fullName,
            company,
            phone,
        } satisfies RegisterOtpPayload),
    });
}

async function findValidOtp(email: string, purpose: OtpPurpose, otp: string) {
    if (!/^\d{6}$/.test(otp)) {
        throw new AppError("Enter the 6-digit verification code.", 400);
    }

    const challenge = await prisma.emailOtp.findUnique({
        where: { email_purpose: { email, purpose } },
    });
    if (!challenge) {
        throw new AppError("Invalid or expired verification code.", 400);
    }
    if (challenge.expiresAt.getTime() <= Date.now()) {
        await prisma.emailOtp.deleteMany({
            where: { id: challenge.id, codeHash: challenge.codeHash },
        });
        throw new AppError("Verification code expired. Request a new code.", 400);
    }
    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
        await prisma.emailOtp.deleteMany({
            where: { id: challenge.id, codeHash: challenge.codeHash },
        });
        throw new AppError("Too many incorrect codes. Request a new code.", 429);
    }
    if (!verifyOtpHash(otp, challenge.codeHash)) {
        await prisma.emailOtp.updateMany({
            where: {
                id: challenge.id,
                codeHash: challenge.codeHash,
                attempts: { lt: OTP_MAX_ATTEMPTS },
            },
            data: { attempts: { increment: 1 } },
        });
        throw new AppError("Invalid or expired verification code.", 400);
    }

    return challenge;
}

export async function verifyRegistrationOtp(emailInput: string, otp: string) {
    const email = emailInput.trim().toLowerCase();
    const challenge = await findValidOtp(email, "REGISTER", otp);
    let registration: RegisterOtpPayload;
    try {
        registration = JSON.parse(challenge.registrationData || "");
    } catch {
        throw new AppError("Registration verification has expired. Start again.", 400);
    }

    const user = await prisma.$transaction(async (tx) => {
        const consumed = await tx.emailOtp.deleteMany({
            where: {
                id: challenge.id,
                codeHash: challenge.codeHash,
                expiresAt: { gt: new Date() },
                attempts: { lt: OTP_MAX_ATTEMPTS },
            },
        });
        if (consumed.count !== 1) {
            throw new AppError("Invalid or expired verification code.", 400);
        }

        if (await tx.user.findUnique({ where: { email } })) {
            throw new AppError("An account with this email already exists.", 409);
        }

        let organizationId: string | null = null;
        if (registration.company) {
            const org = await tx.organization.create({
                data: {
                    name: registration.company,
                    billingEmail: email,
                },
            });
            organizationId = org.id;
        }

        const created = await tx.user.create({
            data: {
                email,
                passwordHash: registration.passwordHash,
                fullName: registration.fullName,
                role: "CUSTOMER",
                company: registration.company,
                phone: registration.phone,
                organizationId,
                lastLoginAt: new Date(),
            },
        });

        await tx.authEvent.create({
            data: {
                userId: created.id,
                email: created.email,
                eventType: "REGISTER",
                detail: `Customer registered${registration.company ? ` (${registration.company})` : ""}`,
            },
        });
        return created;
    });

    return createAuthResult(user);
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

    return issueEmailOtp({
        email,
        purpose: "LOGIN",
        userId: user.id,
    });
}

export async function verifyLoginOtp(emailInput: string, otp: string) {
    const email = emailInput.trim().toLowerCase();
    const challenge = await findValidOtp(email, "LOGIN", otp);
    const userId = challenge.userId;
    if (!userId) {
        throw new AppError("Invalid or expired verification code.", 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
        const currentUser = await tx.user.findUnique({ where: { id: userId } });
        if (!currentUser || currentUser.email !== email || !currentUser.isActive) {
            throw new AppError("Invalid or expired verification code.", 400);
        }

        const consumed = await tx.emailOtp.deleteMany({
            where: {
                id: challenge.id,
                codeHash: challenge.codeHash,
                expiresAt: { gt: new Date() },
                attempts: { lt: OTP_MAX_ATTEMPTS },
            },
        });
        if (consumed.count !== 1) {
            throw new AppError("Invalid or expired verification code.", 400);
        }

        const signedIn = await tx.user.update({
            where: { id: currentUser.id },
            data: { lastLoginAt: new Date() },
        });
        await tx.authEvent.create({
            data: {
                userId: signedIn.id,
                email: signedIn.email,
                eventType: "LOGIN_SUCCESS",
                detail: `Signed in as ${signedIn.role}`,
            },
        });
        return signedIn;
    });

    return createAuthResult(updated);
}

export async function resendEmailOtp(
    emailInput: string,
    purposeInput: string
) {
    const email = emailInput.trim().toLowerCase();
    const purpose = purposeInput.toUpperCase();
    if (purpose !== "REGISTER" && purpose !== "LOGIN") {
        throw new AppError("Choose a valid verification flow.", 400);
    }

    const challenge = await prisma.emailOtp.findUnique({
        where: { email_purpose: { email, purpose } },
    });
    if (!challenge) {
        return { expiresInSeconds: OTP_EXPIRY_MS / 1000 };
    }

    if (purpose === "REGISTER") {
        if (await prisma.user.findUnique({ where: { email } })) {
            return { expiresInSeconds: OTP_EXPIRY_MS / 1000 };
        }
        return issueEmailOtp({
            email,
            purpose,
            registrationData: challenge.registrationData,
        });
    }

    if (!challenge.userId) {
        return { expiresInSeconds: OTP_EXPIRY_MS / 1000 };
    }
    const user = await prisma.user.findUnique({
        where: { id: challenge.userId },
    });
    if (!user || !user.isActive) {
        return { expiresInSeconds: OTP_EXPIRY_MS / 1000 };
    }
    return issueEmailOtp({
        email,
        purpose,
        userId: challenge.userId,
    });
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