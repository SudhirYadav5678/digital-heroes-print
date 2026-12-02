export const env = {
    NODE_ENV: process.env.NODE_ENV || "development",
    PORT: Number(process.env.PORT || 4000),
    JWT_SECRET:
        process.env.JWT_SECRET ||
        "digital-heroes-express-prisma-secret-2026-dev-only",
    CORS_ORIGIN: process.env.CORS_ORIGIN || true,
    SESSION_COOKIE_NAME: "dh_token",
} as const;