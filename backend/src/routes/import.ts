/**
 * POST /api/import
 * Body: { rows: Record<string, unknown>[] }
 * Returns: ImportResult (imported / skipped / totals)
 *
 * The frontend parses the CSV client-side and posts the parsed rows here; this
 * route runs the AI mapping + validation pipeline and returns structured JSON.
 */

import { Router, Request, Response, NextFunction } from "express";
import { extractRecords } from "../ai/extract.js";

const router = Router();

const MAX_ROWS = 5000;

router.post(
  "/import",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { rows } = req.body ?? {};

      if (!Array.isArray(rows)) {
        return res
          .status(400)
          .json({ error: "Request body must include a 'rows' array." });
      }
      if (rows.length === 0) {
        return res.status(400).json({ error: "'rows' array is empty." });
      }
      if (rows.length > MAX_ROWS) {
        return res.status(413).json({
          error: `Too many rows (${rows.length}). Max is ${MAX_ROWS} per import.`,
        });
      }

      const result = await extractRecords(rows as Record<string, unknown>[]);
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
