"use client";

import { useState } from "react";
import type { ImportResult } from "@/lib/types";
import { CRM_FIELDS } from "@/lib/types";
import { StatCard } from "@/components/ui/StatCard";

interface Props {
  result: ImportResult;
}

type Tab = "imported" | "skipped";

export function ResultView({ result }: Props) {
  const [tab, setTab] = useState<Tab>("imported");
  const total = result.totalImported + result.totalSkipped;
  const rate =
    total > 0 ? Math.round((result.totalImported / total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* summary stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Total rows" value={total} tone="neutral" delay={0} />
        <StatCard
          label="Imported"
          value={result.totalImported}
          tone="signal"
          delay={70}
        />
        <StatCard
          label="Skipped"
          value={result.totalSkipped}
          tone="amber"
          delay={140}
        />
        <StatCard
          label="Success rate"
          value={`${rate}%`}
          tone="signal"
          delay={210}
        />
      </div>

      {/* tabs */}
      <div className="flex items-center gap-1 border-b border-[var(--line)]">
        <TabButton
          active={tab === "imported"}
          onClick={() => setTab("imported")}
          tone="signal"
        >
          Imported · {result.totalImported}
        </TabButton>
        <TabButton
          active={tab === "skipped"}
          onClick={() => setTab("skipped")}
          tone="amber"
          disabled={result.totalSkipped === 0}
        >
          Skipped · {result.totalSkipped}
        </TabButton>
      </div>

      {tab === "imported" ? (
        <ImportedTable result={result} />
      ) : (
        <SkippedTable result={result} />
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  tone,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  tone: "signal" | "amber";
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const color = tone === "signal" ? "var(--signal)" : "var(--amber)";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="relative -mb-px px-4 py-2.5 font-mono text-xs tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-40"
      style={{
        color: active ? color : "var(--text-dim)",
        borderBottom: active
          ? `2px solid ${color}`
          : "2px solid transparent",
      }}
    >
      {children}
    </button>
  );
}

function ImportedTable({ result }: Props) {
  if (result.imported.length === 0) {
    return <Empty message="No records were imported." />;
  }
  return (
    <div className="surface animate-rise overflow-hidden rounded-md">
      <div className="max-h-[56vh] overflow-auto">
        <table className="w-full border-collapse font-mono text-xs">
          <thead className="sticky top-0 z-10">
            <tr>
              <th className="sticky left-0 z-20 border-b border-r border-[var(--line-bright)] bg-[var(--bg-elev-2)] px-3 py-2.5 text-left font-medium text-[var(--text-faint)]">
                #
              </th>
              {CRM_FIELDS.map((f) => (
                <th
                  key={f}
                  className="whitespace-nowrap border-b border-[var(--line-bright)] bg-[var(--bg-elev-2)] px-4 py-2.5 text-left font-medium tracking-wide text-signal"
                  style={{ boxShadow: "inset 0 -1px 0 var(--signal-dim)" }}
                >
                  {f}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.imported.map((rec, i) => (
              <tr
                key={i}
                className="group transition-colors hover:bg-[var(--bg-elev-2)]"
              >
                <td className="sticky left-0 z-[1] border-b border-r border-[var(--line)] bg-[var(--bg-elev)] px-3 py-2 text-right text-[var(--text-faint)] group-hover:bg-[var(--bg-elev-2)]">
                  {i + 1}
                </td>
                {CRM_FIELDS.map((f) => (
                  <td
                    key={f}
                    title={rec[f]}
                    className="max-w-[260px] truncate border-b border-[var(--line)] px-4 py-2 text-[var(--text-dim)]"
                  >
                    {renderCell(f, rec[f])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Enum fields render as colored pills; empty cells as an em dash. */
function renderCell(field: string, value: string) {
  if (value === "") {
    return <span className="text-[var(--text-faint)]">—</span>;
  }
  if (field === "crm_status") {
    return (
      <span className="inline-flex rounded-sm border border-[var(--signal-dim)] bg-[var(--signal)]/10 px-1.5 py-0.5 text-[10px] text-signal">
        {value}
      </span>
    );
  }
  if (field === "data_source") {
    return (
      <span className="inline-flex rounded-sm border border-[var(--line-bright)] px-1.5 py-0.5 text-[10px] text-[var(--text-dim)]">
        {value}
      </span>
    );
  }
  return value;
}

function SkippedTable({ result }: Props) {
  if (result.skipped.length === 0) {
    return <Empty message="Nothing was skipped — every row had a contact." />;
  }
  return (
    <div className="surface animate-rise overflow-hidden rounded-md">
      <div className="max-h-[56vh] overflow-auto">
        <table className="w-full border-collapse font-mono text-xs">
          <thead className="sticky top-0 z-10">
            <tr>
              <th className="sticky left-0 z-20 border-b border-r border-[var(--line-bright)] bg-[var(--bg-elev-2)] px-3 py-2.5 text-left font-medium text-[var(--text-faint)]">
                #
              </th>
              <th className="whitespace-nowrap border-b border-[var(--line-bright)] bg-[var(--bg-elev-2)] px-4 py-2.5 text-left font-medium tracking-wide text-amber-400" style={{ color: "var(--amber)", boxShadow: "inset 0 -1px 0 var(--amber-dim)" }}>
                reason
              </th>
              <th className="whitespace-nowrap border-b border-[var(--line-bright)] bg-[var(--bg-elev-2)] px-4 py-2.5 text-left font-medium tracking-wide text-[var(--text-faint)]">
                original row
              </th>
            </tr>
          </thead>
          <tbody>
            {result.skipped.map((s, i) => (
              <tr
                key={i}
                className="group transition-colors hover:bg-[var(--bg-elev-2)]"
              >
                <td className="sticky left-0 z-[1] border-b border-r border-[var(--line)] bg-[var(--bg-elev)] px-3 py-2 text-right text-[var(--text-faint)] group-hover:bg-[var(--bg-elev-2)]">
                  {i + 1}
                </td>
                <td className="whitespace-nowrap border-b border-[var(--line)] px-4 py-2">
                  <span style={{ color: "var(--amber)" }}>{s.reason}</span>
                </td>
                <td
                  title={JSON.stringify(s.row)}
                  className="max-w-[520px] truncate border-b border-[var(--line)] px-4 py-2 text-[var(--text-faint)]"
                >
                  {JSON.stringify(s.row)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <div className="surface animate-rise rounded-md px-6 py-12 text-center font-mono text-xs text-[var(--text-faint)]">
      {message}
    </div>
  );
}
