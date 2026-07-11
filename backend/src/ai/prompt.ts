/**
 * The field-mapping prompt — the core of this system.
 *
 * The AI's job is ONLY to map arbitrary CSV columns into the fixed CRM schema.
 * All hard rules (skip logic, enum coercion, date parsing, CSV safety) are also
 * re-enforced in code (see crm/validate.ts), so the prompt aims for accuracy,
 * not perfection — the validation layer is the safety net.
 */

import {
  CRM_STATUS_VALUES,
  DATA_SOURCE_VALUES,
  CRM_FIELDS,
} from "../crm/schema.js";

/** Static system instruction — sent once, cacheable, identical across batches. */
export const SYSTEM_INSTRUCTION = `You are a precise data-mapping engine for the GrowEasy CRM.
You receive rows from an arbitrary CSV (Facebook/Google Ads exports, Excel sheets,
real-estate CRM dumps, sales reports, hand-made spreadsheets — column names and
layouts vary wildly). Your ONLY task is to map each input row into the fixed
GrowEasy CRM schema below.

You do NOT invent data. If a field is not present in the input, output an empty
string "" for it. You never guess an email, phone number, or name that isn't there.

Return ONLY valid JSON. No prose, no markdown, no code fences.`;

/**
 * Build the per-batch user prompt. Rows are passed as JSON so the model sees
 * exact keys/values without CSV-quoting ambiguity.
 */
export function buildBatchPrompt(rows: Record<string, unknown>[]): string {
  const statusList = CRM_STATUS_VALUES.map((s) => `  - ${s}`).join("\n");
  const sourceList = DATA_SOURCE_VALUES.map((s) => `  - ${s}`).join("\n");
  const fieldList = CRM_FIELDS.map((f) => `  - ${f}`).join("\n");

  return `## TARGET CRM FIELDS (output every field for every record)
${fieldList}

## FIELD-MAPPING GUIDANCE
- created_at: the lead's creation/entry date. Any parseable date string is fine
  (it will be normalized downstream). If absent, "".
- name: full name of the lead/contact. Combine first+last name columns if split.
- email: the PRIMARY email address.
- country_code: dialing code WITH the leading "+" (e.g. "+91"). If the phone
  column includes a country code, split it out into this field.
- mobile_without_country_code: the phone number WITHOUT the country code and
  without spaces, dashes, or parentheses. Digits only.
- company: company / organization / business name.
- city, state, country: location fields. Split a combined "location" column
  (e.g. "Mumbai, Maharashtra, India") into the three parts when possible.
- lead_owner: the agent/owner/assigned-to (often an email or a person's name).
- crm_status: MUST be exactly one of the allowed values below, or "".
- crm_note: remarks, follow-up notes, comments (see NOTES RULES).
- data_source: MUST be exactly one of the allowed values below, or "".
- possession_time: property possession timeline (real-estate context), else "".
- description: any additional descriptive text that doesn't fit another field.

## ALLOWED crm_status VALUES (use "" if none fits confidently)
${statusList}
Map free-text statuses by meaning, e.g.:
  "interested / follow up / call back / warm"        -> GOOD_LEAD_FOLLOW_UP
  "no answer / not reachable / busy / ringing"       -> DID_NOT_CONNECT
  "not interested / junk / wrong number / cold"      -> BAD_LEAD
  "closed / won / converted / booked / purchased"    -> SALE_DONE
If the status is ambiguous or unmappable, use "".

## ALLOWED data_source VALUES (use "" if none fits confidently)
${sourceList}
Only emit one of these when the source clearly matches. Generic sources like
"facebook", "google", "website", "walk-in" do NOT match — use "" for those.

## NOTES RULES (crm_note)
- Put remarks, follow-up notes, comments and any useful leftover info here.
- MULTIPLE EMAILS: use the first email in the "email" field. Append every
  additional email into crm_note, e.g. "Other emails: x@y.com, z@w.com".
- MULTIPLE PHONES: use the first number in the mobile field. Append every
  additional number into crm_note, e.g. "Other phones: 9876500000".
- Preserve genuinely useful stray data instead of discarding it.

## CSV SAFETY
- Each record is one row. Do NOT include raw line breaks in any value; if a note
  spans multiple lines, join them with "\\n" (a literal backslash-n).

## OUTPUT FORMAT
Return a JSON object of this exact shape (no extra keys, no markdown):
{ "records": [ { <all 15 fields> }, ... ] }
Output exactly one record per input row, in the same order. Do not skip rows
here — downstream code handles skipping.

## INPUT ROWS (JSON)
${JSON.stringify(rows, null, 2)}`;
}
