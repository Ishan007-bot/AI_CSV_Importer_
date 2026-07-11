/**
 * Turn extracted CRM records into a downloadable CSV in the exact GrowEasy
 * column order. Values are already newline-escaped server-side; we only need
 * standard CSV quoting for commas/quotes.
 */

import Papa from "papaparse";
import { CRM_FIELDS, type CrmRecord } from "./types";

export function downloadCrmCsv(records: CrmRecord[], sourceName: string) {
  const csv = Papa.unparse(
    {
      fields: [...CRM_FIELDS],
      data: records.map((r) => CRM_FIELDS.map((f) => r[f] ?? "")),
    },
    { quotes: true }
  );

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = sourceName.replace(/\.csv$/i, "") + "_groweasy_crm.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
