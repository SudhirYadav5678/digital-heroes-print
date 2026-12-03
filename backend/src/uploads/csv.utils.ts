import Papa from "papaparse";
import { AppError } from "../middleware/error.middleware.js";
import type { CsvDocument } from "./uploads.types.js";
export const MAX_CSV_BYTES = 1024 * 1024;

// validate a CSV file, ensuring it is UTF-8 encoded, has valid headers, and contains a reasonable number of rows and columns
export function validateCsv(bytes: Uint8Array): CsvDocument {
  if (!bytes.length || bytes.length > MAX_CSV_BYTES)
    throw new AppError("CSV files must be between 1 byte and 1 MB.", 400);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true })
      .decode(bytes)
      .replace(/^\uFEFF/, "");
  } catch {
    throw new AppError("CSV files must use UTF-8 text encoding.", 400);
  }
  if (text.includes("\0"))
    throw new AppError("Upload a text CSV file, not a binary file.", 400);
  const first = Papa.parse<string[]>(text, {
    preview: 1,
    skipEmptyLines: "greedy",
  });
  const headers = (first.data[0] || []).map((header) => header.trim());
  if (
    !headers.length ||
    headers.length > 50 ||
    headers.some((h) => !h || h.length > 80) ||
    new Set(headers).size !== headers.length
  )
    throw new AppError(
      "CSV headers must be unique, nonempty, and at most 80 characters (up to 50 columns).",
      400,
    );
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
  });
  if (parsed.errors.length)
    throw new AppError("CSV error: " + parsed.errors[0].message, 400);
  if (!parsed.data.length || parsed.data.length > 1000)
    throw new AppError("CSV files must contain 1–1,000 data rows.", 400);
  if (
    parsed.data.some((row) =>
      Object.values(row).some(
        (value) => typeof value !== "string" || value.length > 2000,
      ),
    )
  )
    throw new AppError("CSV cells must contain at most 2,000 characters.", 400);
  return { text, headers, rowCount: parsed.data.length };
}
