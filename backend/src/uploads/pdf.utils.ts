import { createRequire } from "node:module";
import path from "node:path";
import { createCanvas, DOMMatrix, ImageData, Path2D } from "@napi-rs/canvas";
import "../print/fonts.utils.js";
import { AppError } from "../middleware/error.middleware.js";

// rasterize a single-page PDF or PDF-compatible AI file into a PNG image, ensuring it does not exceed the specified pixel limit
export async function rasterizePdf(bytes: Uint8Array, maxPixels = 16000000) {
  Object.assign(globalThis, { DOMMatrix, ImageData, Path2D });

  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");

  const pdfjsDir = path.dirname(
    createRequire(import.meta.url).resolve("pdfjs-dist/package.json"),
  ),
    resource = (name: string) =>
      path.join(pdfjsDir, name).replace(/\\/g, "/") + "/";

  const doc = await getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: true,
    isEvalSupported: false,
    disableFontFace: true,
    standardFontDataUrl: resource("standard_fonts"),
    cMapUrl: resource("cmaps"),
    cMapPacked: true,
    wasmUrl: resource("wasm"),
  }).promise;

  try {
    if (doc.numPages !== 1)
      throw new AppError(
        "Upload a single-page PDF or PDF-compatible AI file.",
        400,
      );
    const page = await doc.getPage(1),
      base = page.getViewport({ scale: 1 }),
      scale = Math.min(
        300 / 72,
        Math.sqrt(maxPixels / (base.width * base.height)),
      ),
      viewport = page.getViewport({ scale });

    const canvas = createCanvas(
      Math.ceil(viewport.width),
      Math.ceil(viewport.height),
    );

    await page.render({
      canvas: canvas as any,
      canvasContext: canvas.getContext("2d") as any,
      viewport,
    }).promise;

    return canvas.toBuffer("image/png");
  } finally {
    await doc.destroy();
  }
}
