export type UserRole = "CUSTOMER" | "ADMIN";

export interface AuthTokenPayload {
    sub: string;
    email: string;
    role: UserRole;
    fullName: string;
}

export interface SafeUser {
    id: string;
    email: string;
    fullName: string;
    role: UserRole;
    company: string | null;
    phone: string | null;
    organizationId: string | null;
    isActive: boolean;
    lastLoginAt: Date | null;
    createdAt: Date;
}

export interface RegisterInput {
    email: string;
    password: string;
    fullName: string;
    company?: string | null;
    phone?: string | null;
}

export interface LoginInput {
    email: string;
    password: string;
}

export interface UpdateProfileInput {
    fullName?: string;
    company?: string | null;
    phone?: string | null;
}

export function toSafeUser(user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    company: string | null;
    phone: string | null;
    organizationId: string | null;
    isActive: boolean;
    lastLoginAt: Date | null;
    createdAt: Date;
}): SafeUser {
    return {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role as UserRole,
        company: user.company,
        phone: user.phone,
        organizationId: user.organizationId,
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
    };
}

export function getRolePermissions(role: "VISITOR" | UserRole): string[] {
    if (role === "ADMIN") {
        return [
            "Manage users & orders",
            "Run the production pipeline",
            "Download print-ready files",
            "Manage products & templates",
            "Access reports & analytics",
        ];
    }
    if (role === "CUSTOMER") {
        return [
            "Manage profile & settings",
            "Configure, design & order products",
            "Approve proofs / request changes",
            "View order history & reorder",
            "Save and reuse past designs",
        ];
    }
    return [
        "View the platform and product ranges",
        "Browse the live work gallery",
        "Use the instant price calculator",
        "Initiate signup / first order",
    ];
}