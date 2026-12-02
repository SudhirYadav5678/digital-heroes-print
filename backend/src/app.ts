import path from "node:path";
import express from "express";
import { authRouter } from "./auth/auth.routes";
import { prisma } from "./config/prisma";
import { corsMiddleware } from "./middleware/cors.middleware";
import { errorHandler } from "./middleware/error.middleware";
import { usersRouter } from "./users/users.routes";
import { catalogRouter } from "./catalog/catalog.routes";

export function createApp() {
    const app = express();

    app.use(corsMiddleware);
    app.use(express.json({ limit: "2mb" }));
    app.use(express.urlencoded({ extended: true }));

    const publicDir = path.join(process.cwd(), "public");
    app.use(express.static(publicDir));

    app.get("/api/v1/health", async (_req, res, next) => {
        try {
            const [users, divisions, products] = await Promise.all([
                prisma.user.count(),
                prisma.division.count(),
                prisma.product.count(),
            ]);
            return res.json({
                ok: true,
                service: "digital-heroes-express-backend",
                orm: "prisma",
                database: "sqlite",
                counts: { users, divisions, products },
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            return next(err);
        }
    });


    // API routes
    app.use("/api/v1/auth", authRouter);
    app.use("/api/v1/admin", usersRouter);
    app.use("/api/v1/catalog", catalogRouter);


    app.use(errorHandler);

    return app;
}