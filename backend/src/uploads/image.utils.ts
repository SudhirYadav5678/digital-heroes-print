import { Resvg } from "@resvg/resvg-js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AppError } from "../middleware/error.middleware.js";
import { fontFiles } from "../print/fonts.utils.js";
import { rasterizePdf } from "./pdf.utils.js";

// normalize an image file, converting it to PNG format and ensuring it meets size and format requirements
export async function normalizeImage(
  bytes: Buffer,
  name: string,
): Promise<Buffer> {
  if (bytes.subarray(0, 5).toString() === "%PDF-") return rasterizePdf(bytes);
  const png = bytes
    .subarray(0, 8)
    .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const webp =
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP";
  if (png || jpeg || webp) {
    const image = await loadImage(bytes);
    if (image.width * image.height > 20000000)
      throw new AppError("Image exceeds the 20-megapixel limit.", 400);
    const canvas = createCanvas(image.width, image.height);
    canvas.getContext("2d").drawImage(image, 0, 0);
    return canvas.toBuffer("image/png");
  }
  if (name.toLowerCase().endsWith(".svg")) {
    const svg = bytes.toString("utf8");
    if (
      !/<svg[\s>]/i.test(svg) ||
      /<!DOCTYPE|<!ENTITY|<script|<foreignObject|<image|href\s*=|url\s*\(|\bon\w+\s*=/i.test(
        svg,
      )
    )
      throw new AppError(
        "SVG must be self-contained vector artwork without scripts, external references, or embedded images. Export as PNG or PDF if needed.",
        400,
      );
    const renderer = new Resvg(svg, {
      fitTo: { mode: "width", value: 2400 },
      font: {
        fontFiles,
        loadSystemFonts: false,
        defaultFontFamily: "Liberation Sans",
      },
    });
    if (renderer.width * renderer.height > 20000000)
      throw new AppError("SVG aspect ratio exceeds the rendering limit.", 400);
    return Buffer.from(renderer.render().asPng());
  }
  throw new AppError(
    "Unsupported image. Use PNG, JPEG, WebP, SVG, a single-page PDF, or PDF-compatible AI.",
    400,
  );
}
