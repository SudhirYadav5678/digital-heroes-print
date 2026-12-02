import fs from "node:fs";
import path from "node:path";
import { GlobalFonts } from "@napi-rs/canvas";

// font dir
const fontDir = path.join(
  process.cwd(),
  fs.existsSync(path.join(process.cwd(), "public/fonts"))
    ? "public/fonts"
    : "backend/public/fonts",
);
export const fontFiles = [
  "LiberationSans-Regular.ttf",
  "LiberationSerif-Regular.ttf",
  "LiberationMono-Regular.ttf",
].map((f) => path.join(fontDir, f));
for (const file of fontFiles)
  if (!GlobalFonts.registerFromPath(file))
    throw new Error(
      "Unable to load bundled print font: " + path.basename(file),
    );

// get the print font name corresponding to a given font name, defaulting to Liberation Sans if not found
export function printFont(value?: string) {
  return (
    (
      {
        Arial: "Liberation Sans",
        Georgia: "Liberation Serif",
        "Courier New": "Liberation Mono",
        "Liberation Sans": "Liberation Sans",
        "Liberation Serif": "Liberation Serif",
        "Liberation Mono": "Liberation Mono",
      } as Record<string, string>
    )[value || ""] || "Liberation Sans"
  );
}
