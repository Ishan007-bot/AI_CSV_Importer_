"use client";

import { useCallback, useRef, useState } from "react";
import { parseCsvFile, CsvParseError } from "@/lib/parseCsv";
import type { ParsedCsv } from "@/lib/types";

interface Props {
  onParsed: (csv: ParsedCsv) => void;
}

export function UploadZone({ onParsed }: Props) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setError(null);
      if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") {
        setError("Please upload a .csv file.");
        return;
      }
      setBusy(true);
      try {
        const parsed = await parseCsvFile(file);
        onParsed(parsed);
      } catch (e) {
        setError(
          e instanceof CsvParseError ? e.message : "Could not parse the file."
        );
      } finally {
        setBusy(false);
      }
    },
    [onParsed]
  );

  return (
    <div className="animate-rise">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-md border border-dashed px-8 py-20 text-center transition-all duration-300 ${
          dragging
            ? "glow-signal scale-[1.01] border-[var(--signal)] bg-[var(--bg-elev-2)]"
            : "border-[var(--line-bright)] bg-[var(--bg-elev)] hover:border-[var(--signal-dim)] hover:bg-[var(--bg-elev-2)]"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {/* animated scanline sweeping the drop area on drag */}
        {dragging && (
          <span
            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[var(--signal)]/25 to-transparent"
            style={{ animation: "scanline 1.2s linear infinite" }}
          />
        )}

        <div
          className={`mb-5 flex h-16 w-16 items-center justify-center rounded-md border transition-colors ${
            dragging
              ? "border-[var(--signal)] text-signal"
              : "border-[var(--line-bright)] text-[var(--text-dim)] group-hover:text-signal"
          }`}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 16V4M12 4l-4 4M12 4l4 4" />
            <path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
          </svg>
        </div>

        <p className="font-mono text-sm tracking-wide text-[var(--text)]">
          {busy ? (
            <span className="text-signal">PARSING…</span>
          ) : dragging ? (
            <span className="text-signal">RELEASE TO PARSE</span>
          ) : (
            <>
              Drop a CSV here, or{" "}
              <span className="text-signal underline decoration-dotted underline-offset-4">
                browse
              </span>
            </>
          )}
        </p>
        <p className="mt-2 max-w-sm font-sans text-xs text-[var(--text-faint)]">
          Any layout works — Facebook, Google Ads, Excel, CRM exports, hand-made
          sheets. Columns are mapped by AI after you confirm.
        </p>
      </label>

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-md border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3 font-mono text-xs text-[var(--danger)]">
          <span className="text-base leading-none">⚠</span>
          {error}
        </div>
      )}
    </div>
  );
}
