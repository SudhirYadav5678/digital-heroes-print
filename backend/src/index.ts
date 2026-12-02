import "dotenv/config";
import { createApp } from "./app";
import { env } from "./config/env";

const app = createApp();

app.listen(env.PORT, () => {
    console.log(
        `Digital Heroes Express + Prisma backend running at http://localhost:${env.PORT}`
    );
});