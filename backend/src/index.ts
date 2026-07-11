import express from "express";
import cors from "cors";
import { config } from "./config.js";

const app = express();

app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: "10mb" }));

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Routes are wired up in Phase 2 (POST /api/import).

app.listen(config.port, () => {
  console.log(`Backend listening on http://localhost:${config.port}`);
});
