import "dotenv/config";
import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
const app = createApp();
const server = app.listen(env.PORT, env.HOST, () =>
    console.log(
        `Digital Heroes ready at ${env.APP_URL}${env.DEMO_MODE ? " (local demo mode)" : ""}`,
    ),
);
for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () =>
        server.close(async () => {
            await prisma.$disconnect();
            process.exit(0);
        }),
    );
