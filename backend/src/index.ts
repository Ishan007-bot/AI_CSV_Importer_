import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import { config, isAllowedOrigin } from "./config.js";
import importRouter from "./routes/import.js";

const app = express();

app.use(
  cors({
    origin: (origin, callback) =>
      isAllowedOrigin(origin)
        ? callback(null, true)
        : callback(new Error(`Origin ${origin} not allowed by CORS`)),
  })
);
app.use(express.json({ limit: "10mb" }));

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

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
