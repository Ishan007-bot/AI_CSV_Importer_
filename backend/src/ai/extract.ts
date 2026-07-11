/**
 * Gemini-backed extraction: chunk rows into batches, ask the model to map each
 * batch into CRM records (JSON mode), retry failed batches, then hand the raw
 * mapped objects to the validation layer.
 *
 * Resilience has two layers:
 *   1. Per-batch retry with backoff (transient errors, malformed JSON).
 *   2. API-key rotation: when a key returns a rate-limit / quota error, we
 *      rotate to the next configured key and try again. Keys from different
 *      Google projects multiply the effective quota.
 */

import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";
import { config } from "../config.js";
import { SYSTEM_INSTRUCTION, buildBatchPrompt } from "./prompt.js";
import { CrmRecord, ImportResult, SkippedRecord } from "../crm/schema.js";
import { validateRecord } from "../crm/validate.js";

const MODEL = config.geminiModel;
const MAX_RETRIES = 2;

/** Split an array into fixed-size chunks. */
export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

/** Heuristic: is this error a rate-limit / quota / exhaustion error worth rotating keys for? */
export function isRateLimitError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("resource has been exhausted") ||
    msg.includes("resource_exhausted") ||
    msg.includes("too many requests")
  );
}

/**
 * Lazily builds and caches one GenerativeModel per configured API key.
 * Rotation just advances an index into config.geminiApiKeys.
 */
class ModelPool {
  private models: (GenerativeModel | null)[];
  private current = 0;

  constructor(private keys: string[]) {
    this.models = keys.map(() => null);
  }

  get size(): number {
    return this.keys.length;
  }

  /** The model for the currently-active key. */
  active(): GenerativeModel {
    if (this.keys.length === 0) {
      throw new Error("No GEMINI_API_KEY configured");
    }
    if (!this.models[this.current]) {
      const genAI = new GoogleGenerativeAI(this.keys[this.current]);
      this.models[this.current] = genAI.getGenerativeModel({
        model: MODEL,
        systemInstruction: SYSTEM_INSTRUCTION,
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      });
    }
    return this.models[this.current]!;
  }

  /** Move to the next key. Returns false if we've exhausted all keys. */
  rotate(): boolean {
    if (this.current >= this.keys.length - 1) return false;
    this.current += 1;
    console.warn(
      `[gemini] rotating to fallback key ${this.current + 1}/${this.keys.length}`
    );
    return true;
  }

  /** 1-based index of the active key, for logging. */
  activeIndex(): number {
    return this.current + 1;
  }
}

let pool: ModelPool | null = null;
function getPool(): ModelPool {
  if (!pool) pool = new ModelPool(config.geminiApiKeys);
  return pool;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Send one batch to Gemini and return the raw mapped objects.
 * - Retries transient/parse errors on the SAME key (backoff).
 * - On a rate-limit error, rotates to the next key and resets retries.
 */
export async function extractBatch(
  rows: Record<string, unknown>[]
): Promise<Record<string, unknown>[]> {
  const p = getPool();
  const prompt = buildBatchPrompt(rows);

  let lastErr: unknown;

  // Outer loop: one pass per available key (rotation on rate-limit).
  for (let keyTry = 0; keyTry < p.size; keyTry++) {
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const model = p.active();
        const result = await model.generateContent(prompt);
        const text = result.response.text();
        const parsed = JSON.parse(text) as { records?: unknown };
        if (!Array.isArray(parsed.records)) {
          throw new Error("Model response missing 'records' array");
        }
        return parsed.records as Record<string, unknown>[];
      } catch (err) {
        lastErr = err;

        // Rate-limited → stop retrying this key, rotate to the next one.
        if (isRateLimitError(err)) {
          if (p.rotate()) break; // break inner loop → outer loop uses new key
          // No more keys to rotate to; give up.
          throw err;
        }

        // Transient/parse error → retry same key with backoff.
        if (attempt < MAX_RETRIES) {
          await sleep(500 * (attempt + 1)); // 500ms, 1000ms
        }
      }
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error("Batch extraction failed");
}

export interface ExtractOptions {
  /** Called after each batch settles, for progress reporting. */
  onBatch?: (info: { index: number; total: number; ok: boolean }) => void;
}

/**
 * Full pipeline: batch rows, extract each batch (retry + key rotation),
 * validate every mapped record (skip rule + normalization), and aggregate.
 *
 * A batch that fails all retries/keys doesn't sink the whole import — its rows
 * are recorded as skipped with the failure reason, and other batches still return.
 */
export async function extractRecords(
  rows: Record<string, unknown>[],
  options: ExtractOptions = {}
): Promise<ImportResult> {
  const batches = chunk(rows, config.batchSize);
  const imported: CrmRecord[] = [];
  const skipped: SkippedRecord[] = [];

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    try {
      const mapped = await extractBatch(batch);

      // Guard against a length mismatch: pair by index, fall back to {}.
      for (let j = 0; j < batch.length; j++) {
        const raw = (mapped[j] ?? {}) as Record<string, unknown>;
        const outcome = validateRecord(raw);
        if (outcome.record) {
          imported.push(outcome.record);
        } else if (outcome.skipped) {
          skipped.push({ row: batch[j], reason: outcome.skipped.reason });
        }
      }
      options.onBatch?.({ index: i, total: batches.length, ok: true });
    } catch (err) {
      const reason =
        err instanceof Error
          ? `AI extraction failed: ${err.message}`
          : "AI extraction failed";
      for (const row of batch) skipped.push({ row, reason });
      options.onBatch?.({ index: i, total: batches.length, ok: false });
    }
  }

  return {
    imported,
    skipped,
    totalImported: imported.length,
    totalSkipped: skipped.length,
  };
}
