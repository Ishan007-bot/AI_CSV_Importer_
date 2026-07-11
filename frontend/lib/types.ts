/**
 * Types mirrored from the backend CRM schema. Kept in the frontend so the
 * result view is fully typed without importing across the service boundary.
 */

export const CRM_FIELDS = [
  "created_at",
  "name",
  "email",
  "country_code",
  "mobile_without_country_code",
  "company",
  "city",
  "state",
  "country",
  "lead_owner",
  "crm_status",
  "crm_note",
  "data_source",
  "possession_time",
  "description",
] as const;

export type CrmField = (typeof CRM_FIELDS)[number];

export type CrmRecord = Record<CrmField, string>;

export interface SkippedRecord {
  row: Record<string, unknown>;
  reason: string;
}

export interface ImportResult {
  imported: CrmRecord[];
  skipped: SkippedRecord[];
  totalImported: number;
  totalSkipped: number;
}

/** A parsed CSV before AI processing: header order + raw string rows. */
export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
  fileName: string;
}
