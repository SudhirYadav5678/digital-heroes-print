import { toSafeUser, type UserRole } from "../auth/auth.types.js";
import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";

export async function listAllUsers() {
    const users = await prisma.user.findMany({
        orderBy: { createdAt: "asc" },
        include: { organization: true },
    });

    return users.map((u) => ({
        ...toSafeUser(u),
        organizationName: u.organization?.name ?? null,
    }));
}

export async function updateUserByAdmin(
    adminId: string,
    adminEmail: string,
    targetUserId: string,
    patch: { isActive?: boolean; role?: UserRole }
) {
    const existing = await prisma.user.findUnique({
        where: { id: targetUserId },
    });
    if (!existing) {
        throw new AppError("User not found.", 404);
    }

    const data: { isActive?: boolean; role?: string } = {};
    if (typeof patch.isActive === "boolean" && existing.id !== adminId) {
        data.isActive = patch.isActive;
    }
    if (
        (patch.role === "CUSTOMER" || patch.role === "ADMIN") &&
        existing.id !== adminId
    ) {
        data.role = patch.role;
    }

    const updated = await prisma.user.update({
        where: { id: targetUserId },
        data,
    });

    await prisma.authEvent.create({
        data: {
            userId: updated.id,
            email: updated.email,
            eventType: "ADMIN_USER_UPDATED",
            detail: `Updated by admin ${adminEmail}`,
        },
    });

    return toSafeUser(updated);
}

export async function listAuthEvents() {
    return prisma.authEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
    });
}