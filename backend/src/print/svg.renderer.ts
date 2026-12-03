import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";
import { readStoredUpload } from "../storage/storage.service.js";
import { printFont } from "./fonts.utils.js";
import { fitText } from "../designer/design.utils.js";
import type { Design } from "../designer/designer.types.js";


const esc = (value: unknown) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[char]!,
  );

// get the base64-encoded data URL for an uploaded image by its ID, ensuring it exists
export async function uploadImageData(id: string) {
  const upload = await prisma.upload.findUnique({ where: { id } });
  if (!upload) throw new AppError("Uploaded artwork no longer exists.", 404);
  const bytes = await readStoredUpload(upload);
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

// render an SVG representation of a design with its elements, background, and optional bleed, using cached image data for uploads and fitting text to elements as needed
export async function renderSvg(
  design: Design,
  config: any,
  bleed: number,
  row?: Record<string, string>,
  imageCache = new Map<string, Promise<string>>(),
) {
  const imageData = (id: string) => {
    if (!imageCache.has(id)) imageCache.set(id, uploadImageData(id));
    return imageCache.get(id)!;
  };
  const w = config.widthMm,
    h = config.heightMm,
    b = Math.max(0, bleed);

  let content = `<rect x="${-b}" y="${-b}" width="${w + 2 * b}" height="${h + 2 * b}" fill="${esc(design.backgroundColor)}"/>`;

  if (design.artworkUploadId) {
    const image = await imageData(design.artworkUploadId);

    if (b) {
      const bytes = Buffer.from(image.split(",")[1], "base64"),
        pw = bytes.readUInt32BE(16),
        ph = bytes.readUInt32BE(20);

      const tile = (
        x: number,
        y: number,
        width: number,
        height: number,
        vx: number,
        vy: number,
        vw: number,
        vh: number,
      ) =>
        `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="none" overflow="hidden"><image href="${image}" width="${pw}" height="${ph}"/></svg>`;

      content +=
        tile(-b, 0, b, h, 0, 0, 1, ph) +
        tile(w, 0, b, h, pw - 1, 0, 1, ph) +
        tile(0, -b, w, b, 0, 0, pw, 1) +
        tile(0, h, w, b, 0, ph - 1, pw, 1) +
        tile(-b, -b, b, b, 0, 0, 1, 1) +
        tile(w, -b, b, b, pw - 1, 0, 1, 1) +
        tile(-b, h, b, b, 0, ph - 1, 1, 1) +
        tile(w, h, b, b, pw - 1, ph - 1, 1, 1);
    }

    content += `<image x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" href="${image}"/>`;
  }

  for (const e of design.elements) {
    const transform = `rotate(${e.rotation || 0} ${e.xMm + e.widthMm / 2} ${e.yMm + e.heightMm / 2})`;

    if (e.type === "shape")
      content += `<rect x="${e.xMm}" y="${e.yMm}" width="${e.widthMm}" height="${e.heightMm}" rx="${Math.min(2, e.heightMm / 5)}" fill="${esc(e.fill)}" transform="${transform}"/>`;

    if (e.type === "image" && e.uploadId)
      content += `<image x="${e.xMm}" y="${e.yMm}" width="${e.widthMm}" height="${e.heightMm}" href="${await imageData(e.uploadId)}" transform="${transform}" preserveAspectRatio="xMidYMid meet"/>`;

    if (e.type === "text") {
      const fit = fitText(e, row),
        sizeMm = (fit.size * 25.4) / 72;
      content += `<text x="${e.xMm}" y="${e.yMm + e.heightMm / 2}" dominant-baseline="central" font-family="${esc(printFont(e.fontFamily))}" font-size="${sizeMm}" letter-spacing="${(fit.tracking * 25.4) / 72}" fill="${esc(e.color)}" transform="${transform}">${esc(fit.text)}</text>`;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w + 2 * b}mm" height="${h + 2 * b}mm" viewBox="${-b} ${-b} ${w + 2 * b} ${h + 2 * b}">${content}</svg>`;
}
