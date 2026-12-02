import path from "node:path";
import express from "express";
import { apiRouter } from "./api/api.routes";
import { corsMiddleware } from "./middleware/cors.middleware";
import { securityHeaders } from "./middleware/security";
import { noStore } from "./middleware/request.middleware";
import { errorHandler } from "./middleware/error.middleware";

export function createApp() {
    const app = express();
    app.disable("x-powered-by");
    if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);

    app.use(securityHeaders);
    app.use(corsMiddleware);
    app.use("/api", noStore, apiRouter);
    app.use(
        express.static(path.join(process.cwd(), "public"), { index: "index.html" }),
    );
    app.use(errorHandler);

    return app;
}
