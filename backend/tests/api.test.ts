process.env.STORAGE_DRIVER = "local";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import bcrypt from "bcryptjs";
import { PDFDocument, StandardFonts } from "pdf-lib";

// Integration tests for the full API workflow, including authentication, order creation, proofing, payment, and production. These tests use a temporary SQLite database and local storage to avoid side effects on real data.
const folder = path.resolve("data", "test-" + Date.now()),
  dbPath = path.join(folder, "test.db");
process.env.NODE_ENV = "test";
process.env.DEMO_MODE = "true";
process.env.JWT_SECRET = "integration-test-secret-at-least-32-characters";
process.env.DATABASE_URL = "file:" + dbPath.replace(/\\/g, "/");
process.env.DATA_DIR = folder;
process.env.APP_URL = "http://localhost:4000";
let db: any,
  server: any,
  base = "",
  customerCookie = "",
  otherCookie = "",
  adminCookie = "",
  product: any,
  template: any,
  order: any,
  config: any,
  design: any;

// Helper function to make HTTP requests to the API with optional cookies and JSON bodies. It returns the response status, parsed JSON data, raw bytes, and headers.
async function request(url: string, options: any = {}) {
  const response = await fetch(base + "/api/v1" + url, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.cookie ? { Cookie: options.cookie } : {}),
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const bytes = Buffer.from(await response.arrayBuffer());
  let data: any;
  try {
    data = JSON.parse(bytes.toString());
  } catch {
    data = null;
  }
  return { status: response.status, data, bytes, headers: response.headers };
}

// Helper function to log in a user and retrieve the session cookie. It first requests a demo OTP, then verifies it to obtain the cookie.
async function login(email: string, password: string) {
  const challenge = await request("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  assert.equal(challenge.status, 202);
  assert.match(challenge.data.demoOtp, /^\d{6}$/);
  const result = await request("/auth/login/verify-otp", {
    method: "POST",
    body: { email, otp: challenge.data.demoOtp },
  });
  assert.equal(result.status, 200);
  return result.headers.get("set-cookie")!.split(";")[0];
}
before(
  async () => {
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(dbPath, "");
    const push = spawnSync(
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
    assert.equal(push.status, 0, push.stderr + push.stdout);
    const { prisma } = await import("../src/config/prisma");
    db = prisma;
    const { createApp } = await import("../src/app");
    const hash = await bcrypt.hash("TestPassword123!", 4);
    for (const [email, role] of [
      ["buyer@test.example", "CUSTOMER"],
      ["other@test.example", "CUSTOMER"],
      ["admin@test.example", "ADMIN"],
    ])
      await db.user.create({
        data: {
          email,
          role,
          fullName: email.split("@")[0],
          passwordHash: hash,
        },
      });
    const division = await db.division.create({
      data: {
        name: "Race numbers",
        slug: "race",
        tagline: "Race ready",
        description: "Test race division",
      },
    });
    product = await db.product.create({
      data: {
        name: "Race bibs",
        slug: "race-bibs",
        divisionId: division.id,
        description: "A test product",
        defaultWidthMm: 100,
        defaultHeightMm: 70,
        supportsVariableData: true,
        materialsJson: JSON.stringify([
          { id: "paper", name: "Paper", multiplier: 1 },
        ]),
        finishesJson: JSON.stringify([
          { id: "matte", name: "Matte", flatFee: 0, perUnitFee: 0 },
        ]),
        volumeTiersJson: JSON.stringify([{ minQty: 100, discountPct: 10 }]),
      },
    });
    config = {
      widthMm: 100,
      heightMm: 70,
      quantity: 100,
      materialId: "paper",
      finishId: "matte",
    };
    design = {
      backgroundColor: "#ffffff",
      elements: [
        {
          id: "name",
          type: "text",
          label: "Name",
          xMm: 10,
          yMm: 10,
          widthMm: 80,
          heightMm: 15,
          text: "ALEX MORGAN",
          fontSizePt: 18,
          fontFamily: "Arial",
          color: "#103e38",
          variableKey: "name",
          fittingRules: {
            shrinkToFit: true,
            minFontSize: 6,
            maxFontSize: 30,
            maxTracking: 0.2,
          },
        },
        {
          id: "number",
          type: "text",
          label: "Number",
          xMm: 10,
          yMm: 35,
          widthMm: 80,
          heightMm: 20,
          text: "0042",
          fontSizePt: 28,
          fontFamily: "Arial",
          color: "#103e38",
          variableKey: "number",
          fittingRules: {
            shrinkToFit: true,
            minFontSize: 8,
            maxFontSize: 36,
            maxTracking: 0.2,
          },
        },
      ],
    };
    server = createApp().listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    base = "http://127.0.0.1:" + server.address().port;
    customerCookie = await login("buyer@test.example", "TestPassword123!");
    otherCookie = await login("other@test.example", "TestPassword123!");
    adminCookie = await login("admin@test.example", "TestPassword123!");
  },
  { timeout: 30000 },
);
after(async () => {
  if (server) await new Promise<void>((resolve) => server.close(resolve));
  if (db) await db.$disconnect();
  const dataRoot = path.resolve("data");
  if (folder.startsWith(dataRoot + path.sep))
    await fs.rm(folder, { recursive: true, force: true });
});
test("full customer-to-production workflow and isolation", async (t) => {
  await t.test(
    "cookie authentication works and admin routes are protected",
    async () => {
      const me = await request("/auth/me", { cookie: customerCookie });
      assert.equal(me.data.authenticated, true);
      assert.equal(
        (await request("/admin/users", { cookie: customerCookie })).status,
        403,
      );
      assert.equal((await request("/orders")).status, 401);
    },
  );
  await t.test(
    "creates an order with server prices and an immutable v1 proof",
    async () => {
      const result = await request("/orders", {
        method: "POST",
        cookie: customerCookie,
        body: {
          productId: product.id,
          configuration: { ...config, total: 0.01 },
          design,
          csv: "name,number\nAlex Morgan,0042\nSam Taylor,0043",
        },
      });
      assert.equal(result.status, 201, JSON.stringify(result.data));
      order = result.data.order;
      assert.equal(order.activeProofVersion, 1);
      assert.equal(order.proofVersions[0].status, "PENDING");
      assert.equal(order.paymentStatus, "UNPAID");
      assert.ok(order.pricing.total > 1);
      assert.equal(order.configuration.variableData.length, 2);
      assert.equal(order.printFiles, undefined);
    },
  );
  await t.test(
    "other customers cannot see orders or invoices; customer production access is denied",
    async () => {
      assert.equal(
        (await request("/orders/" + order.id, { cookie: otherCookie })).status,
        404,
      );
      assert.equal(
        (
          await request("/orders/" + order.id + "/invoice", {
            cookie: otherCookie,
          })
        ).status,
        404,
      );
      assert.equal(
        (
          await request("/admin/orders/" + order.id + "/files", {
            cookie: customerCookie,
          })
        ).status,
        403,
      );
    },
  );
  await t.test(
    "unapproved jobs cannot generate files or enter production",
    async () => {
      assert.equal(
        (
          await request("/admin/orders/" + order.id + "/generate", {
            method: "POST",
            cookie: adminCookie,
          })
        ).status,
        409,
      );
      assert.equal(
        (
          await request("/admin/orders/" + order.id + "/status", {
            method: "PATCH",
            cookie: adminCookie,
            body: { status: "PRODUCTION" },
          })
        ).status,
        409,
      );
    },
  );
  await t.test(
    "change requests and admin revisions preserve the old proof",
    async () => {
      assert.equal(
        (
          await request("/orders/" + order.id + "/proof/review", {
            method: "POST",
            cookie: customerCookie,
            body: { version: 1, action: "CHANGES", note: "Use updated text" },
          })
        ).status,
        200,
      );
      const revised = structuredClone(design);
      revised.elements[0].text = "UPDATED NAME";
      assert.equal(
        (
          await request("/admin/orders/" + order.id + "/revisions", {
            method: "POST",
            cookie: adminCookie,
            body: { design: revised },
          })
        ).status,
        201,
      );
      const detail = (
        await request("/orders/" + order.id, { cookie: customerCookie })
      ).data.order;
      assert.equal(detail.activeProofVersion, 2);
      assert.equal(detail.proofVersions.length, 2);
      assert.equal(
        detail.proofVersions.find((p: any) => p.version === 1).status,
        "CHANGES_REQUESTED",
      );
      assert.equal(
        detail.proofVersions.find((p: any) => p.version === 1).design
          .elements[0].text,
        "ALEX MORGAN",
      );
    },
  );
  await t.test(
    "stale approvals and administrator self-approval are rejected",
    async () => {
      assert.equal(
        (
          await request("/orders/" + order.id + "/proof/review", {
            method: "POST",
            cookie: customerCookie,
            body: { version: 1, action: "APPROVE" },
          })
        ).status,
        409,
      );
      assert.equal(
        (
          await request("/orders/" + order.id + "/proof/review", {
            method: "POST",
            cookie: adminCookie,
            body: { version: 2, action: "APPROVE" },
          })
        ).status,
        403,
      );
    },
  );
  await t.test(
    "current proof approval alone does not bypass payment",
    async () => {
      assert.equal(
        (
          await request("/orders/" + order.id + "/proof/review", {
            method: "POST",
            cookie: customerCookie,
            body: { version: 2, action: "APPROVE" },
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await request("/admin/orders/" + order.id + "/generate", {
            method: "POST",
            cookie: adminCookie,
          })
        ).status,
        409,
      );
    },
  );
  await t.test(
    "demo payment is explicit and generating two CSV rows produces four files",
    async () => {
      assert.deepEqual(
        (
          await request("/orders/" + order.id + "/checkout", {
            method: "POST",
            cookie: customerCookie,
          })
        ).data,
        { demo: true },
      );
      assert.equal(
        (
          await request("/orders/" + order.id + "/demo-pay", {
            method: "POST",
            cookie: customerCookie,
          })
        ).status,
        200,
      );
      const files = await request("/admin/orders/" + order.id + "/generate", {
        method: "POST",
        cookie: adminCookie,
      });
      assert.equal(files.status, 200, JSON.stringify(files.data));
      assert.equal(files.data.files.length, 4);
      const first = files.data.files.find((f: any) => f.name.endsWith(".pdf")),
        pdf = await request(
          "/admin/orders/" +
          order.id +
          "/files?name=" +
          encodeURIComponent(first.name),
          { cookie: adminCookie },
        );
      assert.equal(pdf.status, 200);
      const parsed = await PDFDocument.load(pdf.bytes);
      assert.equal(parsed.getPageCount(), 1);
      assert.ok(
        Math.abs(parsed.getPage(0).getWidth() - (106 * 72) / 25.4) < 0.01,
      );
      const pngFile = files.data.files.find((f: any) =>
        f.name.endsWith(".png"),
      ),
        png = await request(
          "/admin/orders/" +
          order.id +
          "/files?name=" +
          encodeURIComponent(pngFile.name),
          { cookie: adminCookie },
        );
      assert.ok(png.bytes.includes(Buffer.from("pHYs")));
      assert.equal(png.bytes.readUInt32BE(16), Math.ceil((106 / 25.4) * 300));
    },
  );
  await t.test(
    "approved paid jobs advance through production and archive",
    async () => {
      assert.equal(
        (
          await request("/admin/orders/" + order.id + "/status", {
            method: "PATCH",
            cookie: adminCookie,
            body: { status: "PRODUCTION" },
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await request("/admin/orders/" + order.id + "/status", {
            method: "PATCH",
            cookie: adminCookie,
            body: { status: "COMPLETED" },
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await request("/admin/orders/" + order.id + "/revisions", {
            method: "POST",
            cookie: adminCookie,
            body: { design },
          })
        ).status,
        409,
      );
      const reports = (await request("/admin/reports", { cookie: adminCookie }))
        .data;
      assert.equal(reports.completed, 1);
      assert.ok(reports.revenue > 0);
    },
  );
  await t.test(
    "reorder creates an unpaid job at current prices without redesigning",
    async () => {
      const result = await request("/orders/" + order.id + "/reorder", {
        method: "POST",
        cookie: customerCookie,
      });
      assert.equal(result.status, 201, JSON.stringify(result.data));
      assert.notEqual(result.data.order.id, order.id);
      assert.equal(result.data.order.paymentStatus, "UNPAID");
      assert.equal(result.data.order.activeProofVersion, 1);
      assert.equal(result.data.order.configuration.variableData.length, 2);
    },
  );
  await t.test(
    "invoice is a valid customer-accessible PDF and accounting export has totals",
    async () => {
      const invoice = await request("/orders/" + order.id + "/invoice", {
        cookie: customerCookie,
      });
      assert.equal(invoice.status, 200);
      assert.equal((await PDFDocument.load(invoice.bytes)).getPageCount(), 1);
      const csv = await request("/admin/accounting", { cookie: adminCookie });
      assert.equal(csv.status, 200);
      assert.ok(csv.bytes.toString().includes("InvoiceNumber"));
    },
  );
  await t.test(
    "saved designs retain configuration and are private",
    async () => {
      const saved = await request("/designs", {
        method: "POST",
        cookie: customerCookie,
        body: {
          name: "Race master",
          productId: product.id,
          configuration: config,
          design,
        },
      });
      assert.equal(saved.status, 201);
      assert.equal(
        (await request("/designs", { cookie: otherCookie })).data.designs
          .length,
        0,
      );
      assert.equal(
        (await request("/designs", { cookie: customerCookie })).data.designs
          .length,
        1,
      );
    },
  );
  await t.test(
    "uploads are private, malicious SVG is rejected, PDF artwork renders",
    async () => {
      const bad = Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      ).toString("base64");
      assert.equal(
        (
          await request("/uploads", {
            method: "POST",
            cookie: customerCookie,
            body: { name: "evil.svg", base64: bad },
          })
        ).status,
        400,
      );
      const pdf = await PDFDocument.create();
      const page = pdf.addPage([200, 100]);
      page.drawText("PRINT READY", {
        x: 20,
        y: 45,
        size: 18,
        font: await pdf.embedFont(StandardFonts.Helvetica),
      });
      const uploaded = await request("/uploads", {
        method: "POST",
        cookie: customerCookie,
        body: {
          name: "artwork.pdf",
          base64: Buffer.from(await pdf.save()).toString("base64"),
        },
      });
      assert.equal(uploaded.status, 201, JSON.stringify(uploaded.data));
      assert.equal(
        (await request("/uploads/" + uploaded.data.id, { cookie: otherCookie }))
          .status,
        404,
      );
      const png = await request("/uploads/" + uploaded.data.id, {
        cookie: customerCookie,
      });
      assert.equal(png.status, 200);
      const { createCanvas, loadImage } = await import("@napi-rs/canvas"),
        image = await loadImage(png.bytes),
        canvas = createCanvas(image.width, image.height),
        ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
      let ink = 0;
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] < 100 && pixels[i + 1] < 100 && pixels[i + 2] < 100)
          ink++;
      assert.ok(
        ink > 500,
        "Uploaded PDF text must render, not produce a blank proof.",
      );
    },
  );

  await t.test(
    "registration requires a single-use OTP and ignores requested admin roles",
    async () => {
      const email = "new-buyer@test.example",
        start = await request("/auth/register", {
          method: "POST",
          body: {
            email,
            password: "AnotherPassword123!",
            fullName: "New Buyer",
            role: "ADMIN",
          },
        });
      assert.equal(start.status, 202);
      const wrong = await request("/auth/register/verify-otp", {
        method: "POST",
        body: { email, otp: "000000" },
      });
      assert.equal(wrong.status, 400);
      const verified = await request("/auth/register/verify-otp", {
        method: "POST",
        body: { email, otp: start.data.demoOtp },
      });
      assert.equal(verified.status, 201);
      assert.equal(verified.data.user.role, "CUSTOMER");
      assert.equal(
        (
          await request("/auth/register/verify-otp", {
            method: "POST",
            body: { email, otp: start.data.demoOtp },
          })
        ).status,
        400,
      );
    },
  );
  await t.test(
    "a new revision relocks previously generated files and clears approval",
    async () => {
      const created = await request("/orders", {
        method: "POST",
        cookie: customerCookie,
        body: { productId: product.id, configuration: config, design },
      }),
        id = created.data.order.id;
      await request("/orders/" + id + "/demo-pay", {
        method: "POST",
        cookie: customerCookie,
      });
      await request("/orders/" + id + "/proof/review", {
        method: "POST",
        cookie: customerCookie,
        body: { version: 1, action: "APPROVE" },
      });
      assert.equal(
        (
          await request("/admin/orders/" + id + "/generate", {
            method: "POST",
            cookie: adminCookie,
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await request("/admin/orders/" + id + "/revisions", {
            method: "POST",
            cookie: adminCookie,
            body: { design },
          })
        ).status,
        201,
      );
      assert.equal(
        (
          await request("/admin/orders/" + id + "/files", {
            cookie: adminCookie,
          })
        ).status,
        403,
      );
      const current = (
        await request("/orders/" + id, { cookie: customerCookie })
      ).data.order;
      assert.equal(current.readyForProduction, false);
      assert.equal(current.approvedProofVersion, null);
      const svg = Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700"><rect width="1000" height="700" fill="#103e38"/></svg>',
      ).toString("base64");
      assert.equal(
        (
          await request("/uploads", {
            method: "POST",
            cookie: otherCookie,
            body: { name: "logo.svg", base64: svg, orderId: id },
          })
        ).status,
        403,
      );
      const attached = await request("/uploads", {
        method: "POST",
        cookie: adminCookie,
        body: { name: "logo.svg", base64: svg, orderId: id },
      });
      assert.equal(attached.status, 201);
      const uploaded = await db.upload.findUnique({
        where: { id: attached.data.id },
      });
      assert.equal(uploaded.userId, current.userId);
      assert.equal(
        (
          await request("/admin/orders/" + id + "/revisions", {
            method: "POST",
            cookie: adminCookie,
            body: {
              design: { artworkUploadId: attached.data.id, elements: [] },
            },
          })
        ).status,
        201,
      );
    },
  );

  await t.test(
    "finished artwork prints with extended bleed while preserving the approved trim",
    async () => {
      const art =
        '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700"><rect width="1000" height="700" fill="#e85b49"/></svg>',
        uploaded = await request("/uploads", {
          method: "POST",
          cookie: customerCookie,
          body: {
            name: "red.svg",
            base64: Buffer.from(art).toString("base64"),
          },
        });
      assert.equal(uploaded.status, 201);
      const d = { artworkUploadId: uploaded.data.id, elements: [] };
      assert.equal(
        (
          await request("/orders", {
            method: "POST",
            cookie: otherCookie,
            body: { productId: product.id, configuration: config, design: d },
          })
        ).status,
        403,
      );
      const created = await request("/orders", {
        method: "POST",
        cookie: customerCookie,
        body: { productId: product.id, configuration: config, design: d },
      });
      assert.equal(created.status, 201, JSON.stringify(created.data));
      const id = created.data.order.id;
      await request("/orders/" + id + "/demo-pay", {
        method: "POST",
        cookie: customerCookie,
      });
      await request("/orders/" + id + "/proof/review", {
        method: "POST",
        cookie: customerCookie,
        body: { version: 1, action: "APPROVE" },
      });
      const generated = await request("/admin/orders/" + id + "/generate", {
        method: "POST",
        cookie: adminCookie,
      });
      assert.equal(generated.status, 200, JSON.stringify(generated.data));
      const pngName = generated.data.files.find((f: any) =>
        f.name.endsWith(".png"),
      ).name,
        png = await request(
          "/admin/orders/" + id + "/files?name=" + encodeURIComponent(pngName),
          { cookie: adminCookie },
        );
      const { createCanvas, loadImage } = await import("@napi-rs/canvas"),
        image = await loadImage(png.bytes),
        canvas = createCanvas(image.width, image.height),
        ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0);
      const pixel = ctx.getImageData(0, 0, 1, 1).data;
      assert.equal(pixel[0], 232);
      assert.equal(pixel[1], 91);
      assert.equal(pixel[2], 73);
    },
  );
  await t.test(
    "catalog changes validate dimensions and inactive products cannot be ordered",
    async () => {
      assert.equal(
        (
          await request("/catalog/admin/products/" + product.id, {
            method: "PATCH",
            cookie: adminCookie,
            body: { minWidthMm: 300, maxWidthMm: 20 },
          })
        ).status,
        400,
      );
      assert.equal(
        (
          await request("/catalog/admin/products/" + product.id, {
            method: "PATCH",
            cookie: customerCookie,
            body: { isActive: false },
          })
        ).status,
        403,
      );
      await request("/catalog/admin/products/" + product.id, {
        method: "PATCH",
        cookie: adminCookie,
        body: { isActive: false },
      });
      assert.equal(
        (await request("/catalog/products/" + product.slug)).status,
        404,
      );
      assert.equal(
        (
          await request("/orders", {
            method: "POST",
            cookie: customerCookie,
            body: { productId: product.id, configuration: config, design },
          })
        ).status,
        404,
      );
    },
  );
  await t.test(
    "cross-origin writes and unconfigured webhooks are rejected",
    async () => {
      assert.equal(
        (
          await request("/orders", {
            method: "POST",
            cookie: customerCookie,
            headers: { Origin: "https://other.example" },
            body: {},
          })
        ).status,
        403,
      );
      assert.equal(
        (
          await request("/payments/webhook", {
            method: "POST",
            body: { fake: true },
          })
        ).status,
        503,
      );
    },
  );
});
