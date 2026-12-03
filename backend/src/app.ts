import path from "node:path";
import express from "express";
import { apiRouter } from "./api/api.routes.js";
import { corsMiddleware } from "./middleware/cors.middleware.js";
import { securityHeaders } from "./middleware/security.js";
import { noStore } from "./middleware/request.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";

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
