import dotenv from "dotenv";

dotenv.config();

/**
 * Collect Gemini API keys for rotation. We accept a primary key plus optional
 * numbered fallbacks (GEMINI_API_KEY_2, GEMINI_API_KEY_3). When one key hits a
 * rate-limit / quota error, the extractor rotates to the next key.
 */
function collectGeminiKeys(): string[] {
  const keys = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
  ];
  // De-dupe (in case the same key is pasted twice) and drop blanks.
  return [...new Set(keys.map((k) => (k ?? "").trim()).filter(Boolean))];
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  geminiApiKeys: collectGeminiKeys(),
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-flash-latest",
  corsOrigins: (process.env.CORS_ORIGIN ?? "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  batchSize: Number(process.env.BATCH_SIZE) || 20,
};

/**
 * CORS origin check. Allows configured origins exactly, plus (when the config
 * contains "*") any origin. Requests with no Origin header (curl, health checks,
 * same-origin) are always allowed.
 */
export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  if (config.corsOrigins.includes("*")) return true;
  return config.corsOrigins.includes(origin);
}
