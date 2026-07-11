"use client";

import type { ParsedCsv } from "@/lib/types";

interface Props {
  csv: ParsedCsv;
  /** Cap rendered rows for the preview; full file is still sent on confirm. */
  maxRows?: number;
}

export function PreviewTable({ csv, maxRows = 100 }: Props) {
  const shown = csv.rows.slice(0, maxRows);
  const hidden = csv.rows.length - shown.length;

  return (
    <div className="animate-rise">
      <div className="surface overflow-hidden rounded-md">
        {/* The scroll container: both axes, sticky header inside */}
        <div className="max-h-[52vh] overflow-auto">
          <table className="w-full border-collapse font-mono text-xs">
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="sticky left-0 z-20 border-b border-r border-[var(--line-bright)] bg-[var(--bg-elev-2)] px-3 py-2.5 text-left font-medium text-[var(--text-faint)]">
                  #
                </th>
                {csv.headers.map((h) => (
                  <th
                    key={h}
                    className="whitespace-nowrap border-b border-[var(--line-bright)] bg-[var(--bg-elev-2)] px-4 py-2.5 text-left font-medium tracking-wide text-signal"
                    style={{
                      boxShadow: "inset 0 -1px 0 var(--signal-dim)",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((row, i) => (
                <tr
                  key={i}
                  className="group transition-colors hover:bg-[var(--bg-elev-2)]"
                >
                  <td className="sticky left-0 z-[1] border-b border-r border-[var(--line)] bg-[var(--bg-elev)] px-3 py-2 text-right text-[var(--text-faint)] group-hover:bg-[var(--bg-elev-2)]">
                    {i + 1}
                  </td>
                  {csv.headers.map((h) => {
                    const val = row[h] ?? "";
                    return (
                      <td
                        key={h}
                        title={val}
                        className="max-w-[280px] truncate border-b border-[var(--line)] px-4 py-2 text-[var(--text-dim)]"
                      >
                        {val === "" ? (
                          <span className="text-[var(--text-faint)]">—</span>
                        ) : (
                          val
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {hidden > 0 && (
        <p className="mt-3 text-center font-mono text-xs text-[var(--text-faint)]">
          Showing first {maxRows} of {csv.rows.length} rows · all{" "}
          {csv.rows.length} will be processed on confirm
        </p>
      )}
    </div>
  );
}
