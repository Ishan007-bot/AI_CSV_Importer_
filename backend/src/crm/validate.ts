/**
 * Post-AI validation & normalization. The AI does the *mapping*; this module
 * enforces the hard *rules* in code so correctness never depends on the model
 * behaving perfectly:
 *   - skip records with neither email nor mobile
 *   - coerce invalid enum values to ""
 *   - normalize created_at to a `new Date()`-parseable string
 *   - escape newlines so each record stays a single valid CSV row
 */

import {
  CrmRecord,
  CRM_FIELDS,
  isCrmStatus,
  isDataSource,
} from "./schema.js";

/** Trim a value to a string, treating null/undefined/"null"/"undefined" as "". */
function clean(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = String(value).trim();
  if (s.toLowerCase() === "null" || s.toLowerCase() === "undefined") return "";
  return s;
}

/**
 * Replace real line breaks with the literal escape sequence "\n" so a record
 * can never break CSV row integrity. Applied to every string field.
 */
export function escapeNewlines(value: string): string {
  return value.replace(/\r\n/g, "\\n").replace(/[\r\n]/g, "\\n");
}

/**
 * Normalize a date string to something `new Date()` can parse. Returns "" if the
 * value is absent or unparseable (better empty than a bogus date downstream).
 */
export function normalizeDate(value: unknown): string {
  const s = clean(value);
  if (!s) return "";
  const parsed = new Date(s);
  if (Number.isNaN(parsed.getTime())) return "";
  // ISO string is guaranteed round-trippable through `new Date()`.
  return parsed.toISOString();
}

/** True when a record has neither a usable email nor a usable mobile number. */
export function hasNoContact(record: {
  email?: unknown;
  mobile_without_country_code?: unknown;
}): boolean {
  return !clean(record.email) && !clean(record.mobile_without_country_code);
}

/**
 * Take a raw AI-produced object and normalize it into a strict CrmRecord.
 * Every field is trimmed, newline-escaped, and enum fields are coerced to "".
 */
export function normalizeRecord(raw: Record<string, unknown>): CrmRecord {
  const record = {} as CrmRecord;

  for (const field of CRM_FIELDS) {
    let value = clean(raw[field]);

    if (field === "created_at") {
      value = normalizeDate(value);
    } else if (field === "crm_status") {
      value = isCrmStatus(value) ? value : "";
    } else if (field === "data_source") {
      value = isDataSource(value) ? value : "";
    } else {
      value = escapeNewlines(value);
    }

    // TypeScript can't narrow the dynamic key; the values above are all valid.
    (record[field] as string) = value;
  }

  return record;
}

export interface ValidationOutcome {
  record?: CrmRecord;
  skipped?: { reason: string };
}

/**
 * Validate a single AI-produced record. Returns either a normalized record or
 * a skip reason. The one hard skip rule: no email AND no mobile.
 */
export function validateRecord(raw: Record<string, unknown>): ValidationOutcome {
  const record = normalizeRecord(raw);

  if (hasNoContact(record)) {
    return { skipped: { reason: "No email or mobile number" } };
  }

  return { record };
}
