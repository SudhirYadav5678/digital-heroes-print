import type { Design, Element } from "./designer.types.js";
import { printFont } from "../print/fonts.utils.js";

import { createCanvas } from "@napi-rs/canvas";

import Papa from "papaparse";

import { AppError } from "../middleware/error.middleware.js";

const colour = (s: any, fallback: string) =>
  typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s) ? s : fallback;

export function normalizeDesign(
  input: any,
  config: any,
  safeMarginMm: number,
): Design {
  if (input?.artworkUploadId) {
    if (typeof input.artworkUploadId !== "string")
      throw new AppError("Invalid uploaded artwork.", 400);
    return {
      backgroundColor: "#ffffff",
      elements: [],
      artworkUploadId: input.artworkUploadId,
    };
  }

  if (
    !input ||
    !Array.isArray(input.elements) ||
    input.elements.length < 1 ||
    input.elements.length > 50
  )
    throw new AppError("Add between 1 and 50 design elements.", 400);

  const margin = Math.min(
    safeMarginMm,
    config.widthMm / 8,
    config.heightMm / 8,
  );

  const elements: Element[] = input.elements.map((e: any, i: number) => {
    const type = e.type;
    if (!["text", "shape", "image"].includes(type))
      throw new AppError("Unsupported artwork element.", 400);

    const x = Number(e.xMm),
      y = Number(e.yMm),
      w = Number(e.widthMm),
      h = Number(e.heightMm),
      rotation = Number(e.rotation || 0);

    if (
      ![x, y, w, h, rotation].every(Number.isFinite) ||
      w <= 0 ||
      h <= 0 ||
      Math.abs(rotation) > 180
    )
      throw new AppError("Invalid element position or size.", 400);

    const rad = (rotation * Math.PI) / 180,
      rw = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad)),
      rh = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));

    if (
      x + w / 2 - rw / 2 < margin - 0.01 ||
      y + h / 2 - rh / 2 < margin - 0.01 ||
      x + w / 2 + rw / 2 > config.widthMm - margin + 0.01 ||
      y + h / 2 + rh / 2 > config.heightMm - margin + 0.01
    )
      throw new AppError(
        `Element ${e.label || i + 1} extends outside the safe print area. Move or shrink it.`,
        400,
      );

    const fontSize = Number(e.fontSizePt || 18),
      rules = e.fittingRules || {};

    if (!Number.isFinite(fontSize) || fontSize < 4 || fontSize > 250)
      throw new AppError("Font size must be between 4 and 250 pt.", 400);

    const min = Math.max(4, Math.min(100, Number(rules.minFontSize) || 6)),
      max = Math.max(min, Math.min(250, Number(rules.maxFontSize) || fontSize));

    return {
      id: String(e.id || `el-${i}`).slice(0, 60),
      type,
      label: String(e.label || type).slice(0, 100),
      xMm: x,
      yMm: y,
      widthMm: w,
      heightMm: h,
      rotation,
      text: String(e.text || "").slice(0, 2000),
      fontSizePt: fontSize,
      fontFamily: printFont(e.fontFamily),
      color: colour(e.color, "#103e38"),
      fill: colour(e.fill, "#103e38"),
      variableKey:
        typeof e.variableKey === "string"
          ? e.variableKey.slice(0, 80)
          : undefined,
      uploadId: typeof e.uploadId === "string" ? e.uploadId : undefined,
      fittingRules: {
        shrinkToFit: rules.shrinkToFit !== false,
        minFontSize: min,
        maxFontSize: max,
        maxTracking: Math.max(0, Math.min(3, Number(rules.maxTracking) || 0)),
      },
    };
  });

  return {
    backgroundColor: colour(input.backgroundColor, "#ffffff"),
    elements,
  };
}

const measure = createCanvas(1, 1).getContext("2d");

export function fitText(el: Element, row?: Record<string, string>) {
  const text =
    el.variableKey && row && row[el.variableKey] !== undefined
      ? row[el.variableKey]
      : el.text || "";

  const rules = el.fittingRules || {
    shrinkToFit: true,
    minFontSize: 6,
    maxFontSize: el.fontSizePt || 18,
    maxTracking: 0,
  };

  let size = Math.min(el.fontSizePt || 18, rules.maxFontSize),
    tracking = 0;

  const widthPt = (el.widthMm * 72) / 25.4,
    heightPt = (el.heightMm * 72) / 25.4;

  const width = () => {
    measure.font = `${size}px "${printFont(el.fontFamily)}"`;
    return measure.measureText(text).width;
  };

  if (rules.shrinkToFit && text) {
    const ratio = Math.min(
      1,
      widthPt / Math.max(1, width()),
      heightPt / (size * 1.2),
    );
    size = Math.max(rules.minFontSize, size * ratio);
  }

  if (width() > widthPt && rules.maxTracking && text.length > 1)
    tracking = -Math.min(
      rules.maxTracking,
      (width() - widthPt) / (text.length - 1),
    );

  const fits =
    width() + Math.max(0, text.length - 1) * tracking <= widthPt + 0.1 &&
    size * 1.2 <= heightPt + 0.1;

  return { text, size, tracking, fits };
}

export function validateFitting(
  design: Design,
  rows: Record<string, string>[] = [],
) {
  const warnings: string[] = [];

  for (const [rowIndex, row] of (rows.length ? rows : [undefined]).entries())
    for (const e of design.elements)
      if (e.type === "text" && !fitText(e, row).fits)
        warnings.push(
          `${rows.length ? `Row ${rowIndex + 1}: ` : ""}${e.label || "Text"} does not fit. Shorten it, enlarge its box, or lower the minimum font size.`,
        );

  return {
    score: Math.max(0, 100 - warnings.length * 20),
    warnings: warnings.slice(0, 20),
  };
}

export function parseVariableCsv(
  csv: any,
  design: Design,
  product: any,
  quantity: number,
) {
  if (!csv) return [];

  if (!product.supportsVariableData)
    throw new AppError("This product does not support variable data.", 400);

  if (typeof csv !== "string" || csv.length > 1024 * 1024)
    throw new AppError("CSV must be smaller than 1 MB.", 400);

  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });

  if (parsed.errors.length)
    throw new AppError(`CSV error: ${parsed.errors[0].message}`, 400);

  if (
    !parsed.data.length ||
    parsed.data.length > 1000 ||
    parsed.data.length > quantity
  )
    throw new AppError(
      "CSV must have 1?1,000 rows, and quantity must cover all rows.",
      400,
    );

  for (const e of design.elements)
    if (e.variableKey && !parsed.meta.fields?.includes(e.variableKey))
      throw new AppError(`CSV column "${e.variableKey}" is missing.`, 400);

  if (!design.elements.some((e) => e.variableKey))
    throw new AppError("Map at least one text element to a CSV column.", 400);

  if (
    parsed.data.some((row) =>
      Object.values(row).some(
        (value) => typeof value !== "string" || value.length > 2000,
      ),
    )
  )
    throw new AppError(
      "CSV cells must contain text of at most 2,000 characters.",
      400,
    );

  return parsed.data;
}
