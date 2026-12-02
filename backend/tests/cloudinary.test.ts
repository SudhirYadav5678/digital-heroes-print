import { test, before, after, mock } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs/promises";
import { Writable } from "node:stream";
import { spawnSync } from "node:child_process";
import bcrypt from "bcryptjs";
import { createCanvas } from "@napi-rs/canvas";

const folder = path.resolve("data", "cloudinary-test-" + Date.now());
process.env.NODE_ENV = "test";
process.env.DEMO_MODE = "true";
process.env.STORAGE_DRIVER = "cloudinary";
process.env.JWT_SECRET = "cloudinary-test-secret-at-least-32-characters";
process.env.DATABASE_URL =
  "file:" + path.join(folder, "test.db").replace(/\\/g, "/");
process.env.DATA_DIR = folder;
process.env.CLOUDINARY_CLOUD_NAME = "cloudinary-fixture";
process.env.CLOUDINARY_API_KEY = "fixture-api-key";
process.env.CLOUDINARY_API_SECRET = "fixture-api-secret-never-a-live-key";
process.env.CLOUDINARY_FOLDER = "digital-heroes-test";

let db: any,
  server: any,
  base = "",
  customer = "",
  other = "",
  admin = "",
  product: any,
  image: any,
  csv: any,
  order: any,
  design: any,
  realSignedUrl: any;
const originalFetch = globalThis.fetch;
const assets = new Map<string, { bytes: Buffer; options: any }>();
const uploads: any[] = [];

// Helper function to make HTTP requests to the test server
async function request(route: string, options: any = {}) {
  const response = await originalFetch(base + "/api/v1" + route, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.cookie ? { Cookie: options.cookie } : {}),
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

// Helper function to log in a user and retrieve the session cookie
async function login(email: string) {
  const start = await request("/auth/login", {
    method: "POST",
    body: { email, password: "CloudPassword123!" },
  });
  assert.equal(start.status, 202);
  const verified = await request("/auth/login/verify-otp", {
    method: "POST",
    body: { email, otp: start.data.demoOtp },
  });
  assert.equal(verified.status, 200);
  return verified.headers.get("set-cookie")!.split(";")[0];
}
const configuration = {
  widthMm: 100,
  heightMm: 70,
  quantity: 100,
  materialId: "paper",
  finishId: "matte",
};
const csvText = 'name,number\n"Morgan, Alex",0007\nSam Taylor,0008';

before(
  async () => {
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, "test.db"), "");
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
    const { cloudinary } = await import("../src/config/cloudinary");
    realSignedUrl = cloudinary.url.bind(cloudinary);
    mock.method(
      cloudinary.uploader,
      "upload_stream",
      (options: any, callback: any) => {
        const chunks: Buffer[] = [];
        return new Writable({
          write(chunk, _encoding, done) {
            chunks.push(Buffer.from(chunk));
            done();
          },
          final(done) {
            const bytes = Buffer.concat(chunks);
            uploads.push({ ...options });
            assets.set(options.public_id, { bytes, options });
            callback(null, {
              asset_id: "asset-" + uploads.length,
              public_id: options.public_id,
              resource_type: options.resource_type,
              type: options.type,
              version: uploads.length,
              ...(options.resource_type === "image" ? { format: "png" } : {}),
            });
            done();
          },
        });
      },
    );
    mock.method(cloudinary, "url", (publicId: string, options: any) => {
      assert.equal(options.type, "authenticated");
      assert.equal(options.sign_url, true);
      return `https://res.cloudinary.com/cloudinary-fixture/${options.resource_type}/authenticated/s--fixture--/v${options.version}/${publicId}`;
    });
    mock.method(globalThis, "fetch", (async (input: any, options: any) => {
      const url = String(input);
      if (!url.startsWith("https://res.cloudinary.com/"))
        throw new Error("Unexpected external network request in test: " + url);
      assert.equal(options.redirect, "error");
      const match = url.match(/\/v\d+\/(.+)$/);
      const asset = match
        ? assets.get(decodeURIComponent(match[1]))
        : undefined;
      return asset
        ? new Response(new Uint8Array(asset.bytes), { status: 200 })
        : new Response("Not found", { status: 404 });
    }) as typeof fetch);
    const { prisma } = await import("../src/config/prisma");
    db = prisma;
    const hash = await bcrypt.hash("CloudPassword123!", 4);
    for (const [email, role] of [
      ["buyer@cloud.example", "CUSTOMER"],
      ["other@cloud.example", "CUSTOMER"],
      ["admin@cloud.example", "ADMIN"],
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
        name: "Cloud print",
        slug: "cloud-print",
        tagline: "Test",
        description: "Test",
      },
    });
    product = await db.product.create({
      data: {
        divisionId: division.id,
        slug: "cloud-bibs",
        name: "Cloud bibs",
        description: "Cloud upload fixture",
        defaultWidthMm: 100,
        defaultHeightMm: 70,
        supportsVariableData: true,
        materialsJson: JSON.stringify([
          { id: "paper", name: "Paper", multiplier: 1 },
        ]),
        finishesJson: JSON.stringify([
          { id: "matte", name: "Matte", flatFee: 0, perUnitFee: 0 },
        ]),
      },
    });
    const { createApp } = await import("../src/app");
    server = createApp().listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    base = "http://127.0.0.1:" + server.address().port;
    customer = await login("buyer@cloud.example");
    other = await login("other@cloud.example");
    admin = await login("admin@cloud.example");
  },
  { timeout: 30000 },
);
after(async () => {
  if (server) await new Promise<void>((resolve) => server.close(resolve));
  if (db) await db.$disconnect();
  mock.restoreAll();
  if (folder.startsWith(path.resolve("data") + path.sep))
    await fs.rm(folder, { recursive: true, force: true });
});

test("Cloudinary-backed image/CSV workflow preserves ownership and print-file gates", async (t) => {
  await t.test(
    "JPEG artwork becomes an authenticated Cloudinary image with persisted metadata",
    async () => {
      const canvas = createCanvas(640, 480);
      const context = canvas.getContext("2d");
      context.fillStyle = "#103e38";
      context.fillRect(0, 0, 640, 480);
      const response = await request("/uploads/images", {
        method: "POST",
        cookie: customer,
        body: {
          name: "brand.jpg",
          base64: canvas.toBuffer("image/jpeg").toString("base64"),
        },
      });
      assert.equal(response.status, 201, JSON.stringify(response.data));
      image = response.data;
      assert.equal(image.storageProvider, "cloudinary");
      assert.equal(image.mime, "image/png");
      assert.equal(image.width, 640);
      const record = await db.upload.findUnique({ where: { id: image.id } });
      const metadata = JSON.parse(record.storageJson);
      assert.equal(metadata.provider, "cloudinary");
      assert.equal(metadata.resourceType, "image");
      assert.equal(metadata.deliveryType, "authenticated");
      assert.ok(!metadata.publicId.endsWith(".png"));
      assert.equal(uploads.at(-1).format, "png");
      assert.equal(uploads.at(-1).overwrite, false);
      const retrieved = await request("/uploads/" + image.id, {
        cookie: customer,
      });
      assert.equal(retrieved.status, 200);
      assert.deepEqual([...retrieved.bytes.subarray(0, 4)], [137, 80, 78, 71]);
    },
  );
  await t.test(
    "CSV is a validated authenticated raw asset and is downloadable only by owner/admin",
    async () => {
      const response = await request("/uploads/csv", {
        method: "POST",
        cookie: customer,
        body: {
          name: "participants.csv",
          base64: Buffer.from("\ufeff" + csvText).toString("base64"),
        },
      });
      assert.equal(response.status, 201, JSON.stringify(response.data));
      csv = response.data;
      assert.equal(csv.rowCount, 2);
      assert.deepEqual(csv.headers, ["name", "number"]);
      assert.equal(csv.text, csvText);
      assert.equal(csv.storageProvider, "cloudinary");
      const record = await db.upload.findUnique({ where: { id: csv.id } });
      const asset = JSON.parse(record.storageJson);
      assert.equal(asset.resourceType, "raw");
      assert.equal(asset.deliveryType, "authenticated");
      assert.ok(asset.publicId.endsWith(".csv"));
      assert.equal(uploads.at(-1).format, undefined);
      const retrieved = await request("/uploads/" + csv.id, {
        cookie: customer,
      });
      assert.equal(retrieved.bytes.toString(), csvText);
      assert.match(retrieved.headers.get("content-disposition")!, /attachment/);
      assert.equal(
        (await request("/uploads/" + csv.id, { cookie: other })).status,
        404,
      );
      assert.equal(
        (await request("/uploads/" + csv.id, { cookie: admin })).status,
        200,
      );
      const signed = realSignedUrl(asset.publicId, {
        resource_type: "raw",
        type: "authenticated",
        sign_url: true,
        secure: true,
        version: asset.version,
      });
      assert.match(signed, /\/raw\/authenticated\/s--[A-Za-z0-9_-]+--\//);
      assert.equal((signed.match(/\.csv/g) || []).length, 1);
      assert.ok(!signed.includes(process.env.CLOUDINARY_API_SECRET!));
    },
  );
  await t.test(
    "invalid CSV and image/CSV MIME confusion are rejected before order capture",
    async () => {
      assert.equal(
        (await request("/uploads/csv", { method: "POST", body: {} })).status,
        401,
      );
      for (const bytes of [
        Buffer.from("name,name\nAlex,7"),
        Buffer.from("name\n"),
        Buffer.from([0xff, 0xfe, 0x00]),
        Buffer.alloc(1024 * 1024 + 1, 65),
      ]) {
        const result = await request("/uploads/csv", {
          method: "POST",
          cookie: customer,
          body: { name: "invalid.csv", base64: bytes.toString("base64") },
        });
        assert.equal(result.status, 400, JSON.stringify(result.data));
      }
      design = {
        backgroundColor: "#ffffff",
        elements: [
          {
            id: "name",
            type: "text",
            xMm: 10,
            yMm: 10,
            widthMm: 80,
            heightMm: 15,
            text: "Alex",
            fontSizePt: 18,
            variableKey: "name",
          },
          {
            id: "number",
            type: "text",
            xMm: 10,
            yMm: 32,
            widthMm: 50,
            heightMm: 15,
            text: "7",
            fontSizePt: 20,
            variableKey: "number",
          },
          {
            id: "logo",
            type: "image",
            xMm: 70,
            yMm: 48,
            widthMm: 15,
            heightMm: 15,
            uploadId: image.id,
          },
        ],
      };
      const body = {
        productId: product.id,
        configuration,
        design,
        csvUploadId: csv.id,
      };
      const invalidGallery = await db.galleryItem.create({
        data: {
          divisionId: product.divisionId,
          divisionSlug: "cloud-print",
          title: "Invalid CSV image",
          clientName: "Test",
          specsSummary: "Test",
          materialUsed: "Test",
          quantityProduced: 1,
          imageUploadId: csv.id,
        },
      });
      assert.equal(
        (await request("/catalog/gallery/" + invalidGallery.id + "/image"))
          .status,
        404,
      );

      const textOnly = {
        ...design,
        elements: design.elements.filter((e: any) => e.type === "text"),
      };
      assert.equal(
        (
          await request("/orders", {
            method: "POST",
            cookie: other,
            body: { ...body, design: textOnly },
          })
        ).status,
        403,
      );
      assert.equal(
        (
          await request("/orders", {
            method: "POST",
            cookie: customer,
            body: { ...body, csv: "name,number\nDifferent,9" },
          })
        ).status,
        400,
      );
      assert.equal(
        (
          await request("/orders", {
            method: "POST",
            cookie: customer,
            body: { ...body, csvUploadId: image.id },
          })
        ).status,
        403,
      );
      const wrongImage = {
        ...design,
        elements: design.elements.map((e: any) =>
          e.type === "image" ? { ...e, uploadId: csv.id } : e,
        ),
      };
      assert.equal(
        (
          await request("/orders", {
            method: "POST",
            cookie: customer,
            body: { ...body, design: wrongImage },
          })
        ).status,
        400,
      );
    },
  );
  await t.test(
    "order and reorder use the stored CSV reference without trusting client rows",
    async () => {
      const result = await request("/orders", {
        method: "POST",
        cookie: customer,
        body: {
          productId: product.id,
          configuration: {
            ...configuration,
            variableData: [{ name: "Tampered", number: "999" }],
          },
          design,
          csvUploadId: csv.id,
        },
      });
      assert.equal(result.status, 201, JSON.stringify(result.data));
      order = result.data.order;
      assert.equal(order.configuration.csvUploadId, csv.id);
      assert.equal(order.configuration.variableData[0].name, "Morgan, Alex");
      const count = uploads.length;
      const reordered = await request("/orders/" + order.id + "/reorder", {
        method: "POST",
        cookie: customer,
      });
      assert.equal(reordered.status, 201, JSON.stringify(reordered.data));
      assert.equal(reordered.data.order.configuration.csvUploadId, csv.id);
      assert.equal(uploads.length, count);
    },
  );
  await t.test(
    "generated PDFs and DPI-tagged PNGs are stored as private raw assets",
    async () => {
      await request("/orders/" + order.id + "/demo-pay", {
        method: "POST",
        cookie: customer,
      });
      await request("/orders/" + order.id + "/proof/review", {
        method: "POST",
        cookie: customer,
        body: { version: 1, action: "APPROVE" },
      });
      const generated = await request(
        "/admin/orders/" + order.id + "/generate",
        { method: "POST", cookie: admin },
      );
      assert.equal(generated.status, 200, JSON.stringify(generated.data));
      assert.equal(generated.data.files.length, 4);
      const record = await db.order.findUnique({ where: { id: order.id } });
      const files = JSON.parse(record.printFilesJson);
      assert.ok(
        files.every(
          (file: any) =>
            file.storage.provider === "cloudinary" &&
            file.storage.resourceType === "raw" &&
            file.storage.deliveryType === "authenticated",
        ),
      );
      const png = files.find((file: any) => file.name.endsWith(".png"));
      const downloaded = await request(
        "/admin/orders/" +
        order.id +
        "/files?name=" +
        encodeURIComponent(png.name),
        { cookie: admin },
      );
      assert.equal(downloaded.status, 200);
      assert.ok(downloaded.bytes.includes(Buffer.from("pHYs")));
      assert.equal(
        (
          await request("/admin/orders/" + order.id + "/files", {
            cookie: customer,
          })
        ).status,
        403,
      );
    },
  );
  await t.test(
    "staff CSV revisions preserve old snapshots, prices and approval gates",
    async () => {
      const revised = "name,number\nRobin Ford,0009\nJordan Ellis,0010";
      const uploaded = await request("/uploads/csv", {
        method: "POST",
        cookie: admin,
        body: {
          orderId: order.id,
          name: "revised.csv",
          base64: Buffer.from(revised).toString("base64"),
        },
      });
      assert.equal(uploaded.status, 201, JSON.stringify(uploaded.data));
      const published = await request(
        "/admin/orders/" + order.id + "/revisions",
        {
          method: "POST",
          cookie: admin,
          body: { design, csvUploadId: uploaded.data.id },
        },
      );
      assert.equal(published.status, 201, JSON.stringify(published.data));
      const current = (
        await request("/orders/" + order.id, { cookie: customer })
      ).data.order;
      assert.equal(current.configuration.csvUploadId, uploaded.data.id);
      assert.equal(current.configuration.variableData[0].name, "Robin Ford");
      assert.equal(current.pricing.total, order.pricing.total);
      assert.equal(
        current.proofVersions.find((proof: any) => proof.version === 1)
          .configuration.csvUploadId,
        csv.id,
      );
      assert.equal(current.readyForProduction, false);
      assert.equal(current.approvedProofVersion, null);
      assert.equal(
        (
          await request("/admin/orders/" + order.id + "/files", {
            cookie: admin,
          })
        ).status,
        403,
      );
    },
  );
});

test("Cloudinary failures do not fall back to public/local storage or reveal credentials", async () => {
  const { uploadCloudinary, downloadCloudinary } = await import(
    "../src/storage/cloudinary.storage"
  );
  const failure: any = {
    upload: async () => {
      throw new Error(process.env.CLOUDINARY_API_SECRET);
    },
    signedUrl: () => "https://res.cloudinary.com/test",
    request: async () => new Response("", { status: 404 }),
  };
  await assert.rejects(
    uploadCloudinary(
      "uploads/test.csv",
      Buffer.from(csvText),
      "text/csv",
      failure,
    ),
    (error: any) =>
      error.statusCode === 503 &&
      !error.message.includes(process.env.CLOUDINARY_API_SECRET),
  );
  const publicResult: any = {
    ...failure,
    upload: async (_bytes: any, options: any) => ({
      asset_id: "x",
      public_id: options.public_id,
      resource_type: "raw",
      type: "upload",
      version: 1,
    }),
  };
  await assert.rejects(
    uploadCloudinary(
      "uploads/test.csv",
      Buffer.from(csvText),
      "text/csv",
      publicResult,
    ),
    (error: any) => error.statusCode === 503,
  );
  let fetched = false;
  const unsafe: any = {
    ...failure,
    signedUrl: () => "http://127.0.0.1/private",
    request: async () => {
      fetched = true;
      return new Response("secret");
    },
  };
  await assert.rejects(
    downloadCloudinary(
      {
        provider: "cloudinary",
        key: "uploads/x.csv",
        mime: "text/csv",
        assetId: "x",
        publicId: "x.csv",
        resourceType: "raw",
        deliveryType: "authenticated",
        version: 1,
      },
      unsafe,
    ),
    (error: any) => error.statusCode === 503,
  );
  assert.equal(fetched, false);
});
