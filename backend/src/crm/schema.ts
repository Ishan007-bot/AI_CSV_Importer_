/**
 * Canonical GrowEasy CRM schema: the target shape the AI must map arbitrary
 * CSV columns into. Enums here are the single source of truth for the allowed
 * values the AI is permitted to emit (validation re-checks them defensively).
 */

/** Allowed CRM status values. Anything else is coerced to "" by validation. */
export const CRM_STATUS_VALUES = [
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE",
] as const;

export type CrmStatus = (typeof CRM_STATUS_VALUES)[number];

/** Allowed data source values. If none match confidently, the field is left blank. */
export const DATA_SOURCE_VALUES = [
  "leads_on_demand",
  "meridian_tower",
  "eden_park",
  "varah_swamy",
  "sarjapur_plots",
] as const;

export type DataSource = (typeof DATA_SOURCE_VALUES)[number];

/**
 * The 15 CRM fields. Every field is a string ("" when absent) so the output is
 * a stable, CSV-friendly shape regardless of what the source CSV provided.
 */
export interface CrmRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: CrmStatus | "";
  crm_note: string;
  data_source: DataSource | "";
  possession_time: string;
  description: string;
}

/** Ordered list of CRM field keys — used for table columns and CSV output. */
export const CRM_FIELDS: (keyof CrmRecord)[] = [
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
];

/** A record the pipeline chose to skip, with a human-readable reason. */
export interface SkippedRecord {
  /** The original source row, preserved for display/debugging. */
  row: Record<string, unknown>;
  reason: string;
}

/** The response shape returned by POST /api/import. */
export interface ImportResult {
  imported: CrmRecord[];
  skipped: SkippedRecord[];
  totalImported: number;
  totalSkipped: number;
}

/** Type guards for the enums. */
export function isCrmStatus(value: unknown): value is CrmStatus {
  return (
    typeof value === "string" &&
    (CRM_STATUS_VALUES as readonly string[]).includes(value)
  );
}

export function isDataSource(value: unknown): value is DataSource {
  return (
    typeof value === "string" &&
    (DATA_SOURCE_VALUES as readonly string[]).includes(value)
  );
}
