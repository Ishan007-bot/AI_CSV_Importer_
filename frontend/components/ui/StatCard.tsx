"use client";

interface Props {
  label: string;
  value: number | string;
  tone?: "signal" | "amber" | "neutral";
  delay?: number;
}

const toneMap = {
  signal: {
    accent: "var(--signal)",
    ring: "var(--signal-dim)",
  },
  amber: {
    accent: "var(--amber)",
    ring: "var(--amber-dim)",
  },
  neutral: {
    accent: "var(--text)",
    ring: "var(--line-bright)",
  },
} as const;

export function StatCard({ label, value, tone = "neutral", delay = 0 }: Props) {
  const c = toneMap[tone];
  return (
    <div
      className="surface animate-rise relative overflow-hidden rounded-md p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* accent hairline on the left edge */}
      <span
        className="absolute inset-y-0 left-0 w-[3px]"
        style={{ background: c.accent, boxShadow: `0 0 16px ${c.ring}` }}
      />
      <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-faint)]">
        {label}
      </p>
      <p
        className="mt-2 font-mono text-4xl font-semibold tabular-nums"
        style={{ color: c.accent }}
      >
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
    </div>
  );
}
