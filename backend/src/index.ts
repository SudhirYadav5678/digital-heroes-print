import "dotenv/config";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
const app = createApp();
const server = app.listen(env.PORT, env.HOST, () =>
    console.log(
        `Digital Heroes API ready at http://${env.HOST}:${env.PORT}${env.DEMO_MODE ? " (local demo mode)" : ""}`,
    ),
);
for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () =>
        server.close(async () => {
            await prisma.$disconnect();
            process.exit(0);
        }),
    );
