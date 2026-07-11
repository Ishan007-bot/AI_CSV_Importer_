/**
 * Client-side CSV parsing (papaparse). This runs on upload — NO AI here.
 * It only turns the file into rows for preview; AI extraction happens later,
 * server-side, after the user confirms.
 */

import Papa from "papaparse";
import type { ParsedCsv } from "./types";

export class CsvParseError extends Error {}

export function parseCsvFile(file: File): Promise<ParsedCsv> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        const headers = (results.meta.fields ?? []).filter(Boolean);
        if (headers.length === 0) {
          reject(new CsvParseError("No columns found. Is this a valid CSV?"));
          return;
        }
        const rows = results.data.filter((row) =>
          Object.values(row).some((v) => String(v ?? "").trim() !== "")
        );
        if (rows.length === 0) {
          reject(new CsvParseError("The file has headers but no data rows."));
          return;
        }
        resolve({ headers, rows, fileName: file.name });
      },
      error: (err) => reject(new CsvParseError(err.message)),
    });
  });
}
