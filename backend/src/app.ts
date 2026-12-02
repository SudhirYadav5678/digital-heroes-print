import path from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { authRouter } from "./auth/auth.routes";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { errorHandler } from "./middleware/error.middleware";
import { usersRouter } from "./users/users.routes";

export function createApp() {
    const app = express();

    app.use(
        cors({
            origin: env.CORS_ORIGIN,
            credentials: true,
        })
    );
    app.use(express.json({ limit: "2mb" }));
    app.use(cookieParser());

    const publicDir = path.join(process.cwd(), "public");
    app.use(express.static(publicDir));

    app.get("/api/health", async (_req, res, next) => {
        try {
            const userCount = await prisma.user.count();
            return res.json({
                ok: true,
                service: "digital-heroes-express-backend",
                orm: "prisma",
                database: "postgresql",
                users: userCount,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            return next(err);
        }
    });

    // API routes
    app.use("/api/auth", authRouter);
    app.use("/api/admin", usersRouter);

    // Error handling middleware
    app.use(errorHandler);

    return app;
}