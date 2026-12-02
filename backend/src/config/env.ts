export const env = {
    NODE_ENV: process.env.NODE_ENV || "development",
    PORT: Number(process.env.PORT || 4000),
    JWT_SECRET:
        process.env.JWT_SECRET ||
        "digital-heroes-express-prisma-secret-2026-dev-only",
    CORS_ORIGIN: process.env.CORS_ORIGIN || true,
    SESSION_COOKIE_NAME: "dh_token",
    SMTP_HOST: process.env.SMTP_HOST || "",
    SMTP_PORT: Number(process.env.SMTP_PORT || 587),
    SMTP_SECURE: process.env.SMTP_SECURE === "true",
    SMTP_USER: process.env.SMTP_USER || "",
    SMTP_PASSWORD: process.env.SMTP_PASSWORD || "",
    SMTP_FROM: process.env.SMTP_FROM || "",
} as const;