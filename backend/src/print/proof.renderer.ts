import { Resvg } from "@resvg/resvg-js";
import { fontFiles } from "./fonts.utils.js";
import { renderSvg } from "./svg.renderer.js";
import type { Design } from "../designer/designer.types.js";

// render a proof image for a given design and configuration, optionally including variable data for a specific row
export async function renderProof(
  design: Design,
  config: any,
  row?: Record<string, string>,
) {
  const svg = await renderSvg(design, config, 0, row),
    width = Math.max(
      100,
      Math.min(1400, Math.round((1400 * config.widthMm) / config.heightMm)),
    );

  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: {
      fontFiles,
      loadSystemFonts: false,
      defaultFontFamily: "Liberation Sans",
    },
  })
    .render()
    .asPng();

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${config.widthMm}mm" height="${config.heightMm}mm" viewBox="0 0 ${config.widthMm} ${config.heightMm}"><image href="data:image/png;base64,${Buffer.from(png).toString("base64")}" width="${config.widthMm}" height="${config.heightMm}"/></svg>`;
}
