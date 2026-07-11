"use client";

import { useEffect, useState } from "react";

interface Props {
  rowCount: number;
}

const PHASES = [
  "Batching rows",
  "Mapping columns with AI",
  "Normalizing fields",
  "Validating & skip-checking",
  "Assembling CRM records",
];

/**
 * Indeterminate progress console shown while the backend extracts. The backend
 * returns one aggregated response, so we can't stream true per-batch progress
 * here; instead we surface staged status + elapsed time to keep the wait honest
 * and alive. (Real per-batch streaming is noted as a future enhancement.)
 */
export function ExtractingOverlay({ rowCount }: Props) {
  const [elapsed, setElapsed] = useState(0);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setElapsed((e) => e + 0.1), 100);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(
      () => setPhase((p) => Math.min(p + 1, PHASES.length - 1)),
      1400
    );
    return () => clearInterval(t);
  }, []);

  return (
    <div className="animate-rise mx-auto max-w-xl">
      <div className="surface relative overflow-hidden rounded-md p-8">
        {/* sweeping scanline */}
        <span
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[var(--signal)]/15 to-transparent"
          style={{ animation: "scanline 2s linear infinite" }}
        />

        <div className="flex items-center gap-3">
          <span className="pulse-dot text-2xl leading-none text-signal">◈</span>
          <div>
            <p className="font-mono text-sm text-signal">EXTRACTING</p>
            <p className="font-sans text-xs text-[var(--text-dim)]">
              {rowCount.toLocaleString()} rows · Gemini field-mapping
            </p>
          </div>
          <span className="ml-auto font-mono text-sm tabular-nums text-[var(--text-faint)]">
            {elapsed.toFixed(1)}s
          </span>
        </div>

        {/* indeterminate bar */}
        <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-elev-2)]">
          <div
            className="h-full w-1/3 rounded-full bg-[var(--signal)]"
            style={{ animation: "indeterminate 1.4s ease-in-out infinite" }}
          />
        </div>

        {/* staged status log */}
        <ul className="mt-6 space-y-1.5 font-mono text-xs">
          {PHASES.map((label, i) => {
            const done = i < phase;
            const active = i === phase;
            return (
              <li
                key={label}
                className={`flex items-center gap-2 ${
                  active
                    ? "text-signal"
                    : done
                      ? "text-[var(--text-dim)]"
                      : "text-[var(--text-faint)]"
                }`}
              >
                <span>
                  {done ? "✓" : active ? "▸" : "·"}
                </span>
                {label}
                {active && <span className="pulse-dot">…</span>}
              </li>
            );
          })}
        </ul>
      </div>

      <style jsx>{`
        @keyframes indeterminate {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(400%);
          }
        }
      `}</style>
    </div>
  );
}
