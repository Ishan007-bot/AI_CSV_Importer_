/**
 * Backend API client. The frontend parses the CSV locally, then POSTs the raw
 * rows here for AI extraction (which only happens after the user confirms).
 */

import type { ImportResult } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ApiError extends Error {}

export async function importRows(
  rows: Record<string, string>[]
): Promise<ImportResult> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    });
  } catch {
    throw new ApiError(
      "Could not reach the extraction server. Is the backend running?"
    );
  }

  if (!res.ok) {
    let message = `Extraction failed (HTTP ${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      /* keep default */
    }
    throw new ApiError(message);
  }

  return (await res.json()) as ImportResult;
}
