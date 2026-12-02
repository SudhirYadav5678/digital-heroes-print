process.env.STORAGE_DRIVER = "local";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs/promises";
import { spawnSync } from "node:child_process";
import Stripe from "stripe";
const folder = path.resolve("data", "webhook-test-" + Date.now());
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "webhook-test-secret-at-least-32-characters";
process.env.DEMO_MODE = "true";
process.env.STRIPE_SECRET_KEY = "sk_test_not_a_live_key";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_only";
process.env.DATABASE_URL =
  "file:" + path.join(folder, "test.db").replace(/\\/g, "/");
process.env.DATA_DIR = folder;
let db: any,
  server: any,
  base = "";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
before(
  async () => {
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, "test.db"), "");
    const result = spawnSync(
      process.execPath,
      [
        "node_modules/prisma/build/index.js",
        "db",
        "push",
        "--skip-generate",
        "--schema",
        "prisma/local.prisma",
      ],
      { env: process.env, encoding: "utf8" },
    );
    assert.equal(result.status, 0, result.stderr);
    const { prisma } = await import("../src/config/prisma");
    db = prisma;
    const { createApp } = await import("../src/app");
    const user = await db.user.create({
        data: {
          email: "webhook@test.example",
          fullName: "Webhook Buyer",
          passwordHash: "unused",
        },
      }),
      division = await db.division.create({
        data: {
          name: "Test",
          slug: "test",
          tagline: "Test",
          description: "Test",
        },
      }),
      product = await db.product.create({
        data: {
          divisionId: division.id,
          slug: "test",
          name: "Test",
          description: "Test",
        },
      });
    await db.order.create({
      data: {
        id: "signed-order",
        orderNumber: "DH-SIGNED-TEST",
        userId: user.id,
        customerEmail: user.email,
        customerName: user.fullName,
        productId: product.id,
        divisionSlug: "test",
        productName: "Test",
        configurationJson: "{}",
        designStateJson: "{}",
        pricingBreakdownJson: JSON.stringify({
          total: 123.45,
          currency: "gbp",
        }),
        xeroPayloadJson: "{}",
        outputDirectory: "test",
      },
    });
    server = createApp().listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    base = "http://127.0.0.1:" + server.address().port;
  },
  { timeout: 30000 },
);
after(async () => {
  if (server) await new Promise<void>((resolve) => server.close(resolve));
  if (db) await db.$disconnect();
  if (folder.startsWith(path.resolve("data") + path.sep))
    await fs.rm(folder, { recursive: true, force: true });
});
async function deliver(changes: any = {}, badSignature = false) {
  const body = JSON.stringify({
    id: "evt_test",
    object: "event",
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test",
        payment_status: "paid",
        amount_total: 12345,
        currency: "gbp",
        metadata: { orderId: "signed-order" },
        payment_intent: "pi_test",
        ...changes,
      },
    },
  });
  const signature = badSignature
    ? "invalid"
    : stripe.webhooks.generateTestHeaderString({
        payload: body,
        secret: process.env.STRIPE_WEBHOOK_SECRET!,
      });
  return fetch(base + "/api/v1/payments/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "stripe-signature": signature,
    },
    body,
  });
}
test("payment webhooks require a valid signature, exact total and currency, and are idempotent", async () => {
  assert.equal((await deliver({}, true)).status, 400);
  assert.equal((await deliver({ amount_total: 1 })).status, 400);
  assert.equal((await deliver({ currency: "usd" })).status, 400);
  assert.equal((await deliver({ payment_status: "unpaid" })).status, 200);
  assert.equal(
    (await db.order.findUnique({ where: { id: "signed-order" } }))
      .paymentStatus,
    "UNPAID",
  );
  assert.equal((await deliver()).status, 200);
  assert.equal(
    (await db.order.findUnique({ where: { id: "signed-order" } }))
      .paymentStatus,
    "PAID",
  );
  assert.equal((await deliver()).status, 200);
  assert.equal(
    await db.emailNotification.count({
      where: { eventType: "PAYMENT_RECEIVED" },
    }),
    1,
  );
});
