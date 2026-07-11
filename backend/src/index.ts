import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import { config, isAllowedOrigin } from "./config.js";
import importRouter from "./routes/import.js";

const app = express();

// Health check — always reachable, never CORS-gated (used by Render probes).
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// CORS: allow configured origins. A disallowed origin simply gets no CORS
// headers (browser blocks it) rather than a thrown 500 — non-browser clients
// (no Origin header) are always allowed through.
app.use(
  cors({
    origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
  })
);
app.use(express.json({ limit: "10mb" }));

// CRM import API
app.use("/api", importRouter);

// 404 for anything else
app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Central error handler — never leak stack traces to the client.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : "Internal server error";
  console.error("[error]", message);
  res.status(500).json({ error: message });
});

app.listen(config.port, () => {
  console.log(`Backend listening on http://localhost:${config.port}`);
});
