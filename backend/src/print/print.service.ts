import type { PrintFile } from "./print.types.js";
import { PDFDocument } from "pdf-lib";
import { Resvg } from "@resvg/resvg-js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/error.middleware.js";
import { writePrivate } from "../storage/storage.service.js";
import { safeName } from "../utils/file.utils.js";
import { fontFiles } from "./fonts.utils.js";
import { renderSvg } from "./svg.renderer.js";

// image dpi and bleed are used to calculate the pixel dimensions of the output files, ensuring they do not exceed production limits
export function pngWithDpi(png: Uint8Array, dpi: number) {
  const crc = (buffer: Buffer) => {
    let value = 0xffffffff;
    for (const byte of buffer) {
      value ^= byte;
      for (let bit = 0; bit < 8; bit++)
        value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
    }
    return (value ^ 0xffffffff) >>> 0;
  };

  const body = Buffer.alloc(13);
  body.write("pHYs", 0);
  body.writeUInt32BE(Math.round(dpi / 0.0254), 4);
  body.writeUInt32BE(Math.round(dpi / 0.0254), 8);
  body[12] = 1;

  const chunk = Buffer.alloc(21);
  chunk.writeUInt32BE(9, 0);
  body.copy(chunk, 4);
  chunk.writeUInt32BE(crc(body), 17);
  return Buffer.concat([
    Buffer.from(png.subarray(0, 33)),
    chunk,
    Buffer.from(png.subarray(33)),
  ]);
}

// generate print-ready PNG and PDF files for a given order, product, and proof, including variable data rows if applicable
export async function makePrintFiles(order: any, product: any, proof: any) {
  const config = JSON.parse(proof.configurationJson),
    design = JSON.parse(proof.designStateJson),
    rows: Record<string, string>[] = config.variableData || [];

  const dpi = product.dpi,
    bleed = product.bleedMm;

  const pixels =
    Math.ceil(((config.widthMm + 2 * bleed) / 25.4) * dpi) *
    Math.ceil(((config.heightMm + 2 * bleed) / 25.4) * dpi);

  if (pixels > 40000000)
    throw new AppError(
      "This size exceeds the 40-megapixel production limit. Reduce dimensions or configure a lower product DPI.",
      400,
    );

  if (pixels * Math.max(1, rows.length) > env.MAX_GENERATION_PIXELS)
    throw new AppError(
      `Split this variable-data job into smaller batches (${env.MAX_GENERATION_PIXELS / 1000000} megapixels maximum per batch).`,
      400,
    );

  const directory = safeName(order.outputDirectory) + `_v${proof.version}`,
    folder = directory;

  const files: PrintFile[] = [];
  const imageCache = new Map<string, Promise<string>>();

  for (const [i, row] of (rows.length ? rows : [undefined]).entries()) {
    const svg = await renderSvg(design, config, bleed, row, imageCache),
      width = Math.ceil(((config.widthMm + 2 * bleed) / 25.4) * dpi);

    const resvg = new Resvg(svg, {
      fitTo: { mode: "width", value: width },
      font: {
        fontFiles,
        loadSystemFonts: false,
        defaultFontFamily: "Liberation Sans",
      },
    }),
      png = pngWithDpi(resvg.render().asPng(), dpi);

    const name = `${safeName(order.orderNumber)}_v${proof.version}${rows.length ? "_row_" + String(i + 1).padStart(4, "0") : ""}`;

    const pdf = await PDFDocument.create(),
      pageW = ((config.widthMm + 2 * bleed) * 72) / 25.4,
      pageH = ((config.heightMm + 2 * bleed) * 72) / 25.4;

    const page = pdf.addPage([pageW, pageH]);
    page.drawImage(await pdf.embedPng(png), {
      x: 0,
      y: 0,
      width: pageW,
      height: pageH,
    });

    const trim = (bleed * 72) / 25.4;
    page.setBleedBox(0, 0, pageW, pageH);
    page.setTrimBox(
      trim,
      trim,
      (config.widthMm * 72) / 25.4,
      (config.heightMm * 72) / 25.4,
    );

    pdf.setTitle(
      `${order.orderNumber} approved proof v${proof.version}${rows.length ? ` row ${i + 1}` : ""}`,
    );
    pdf.setProducer("Digital Heroes server print engine");

    const imageStorage = await writePrivate(
      "orders/" + folder + "/" + name + ".png",
      png,
      "image/png",
    );
    const pdfStorage = await writePrivate(
      "orders/" + folder + "/" + name + ".pdf",
      await pdf.save(),
      "application/pdf",
    );

    files.push(
      {
        name: name + ".pdf",
        path: directory + "/" + name + ".pdf",
        mime: "application/pdf",
        storage: pdfStorage,
      },
      {
        name: name + ".png",
        path: directory + "/" + name + ".png",
        mime: "image/png",
        storage: imageStorage,
      },
    );
  }

  return files;
}
