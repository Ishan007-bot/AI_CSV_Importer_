"use client";

import { useState } from "react";
import { UploadZone } from "@/components/UploadZone";
import { PreviewTable } from "@/components/PreviewTable";
import { Button } from "@/components/ui/Button";
import type { ParsedCsv } from "@/lib/types";

type Stage = "upload" | "preview";

export default function Home() {
  const [csv, setCsv] = useState<ParsedCsv | null>(null);
  const [stage, setStage] = useState<Stage>("upload");

  const reset = () => {
    setCsv(null);
    setStage("upload");
  };

  return (
    <main className="relative z-[2] mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-10 sm:px-8">
      <Header />

      <StepRail stage={stage} />

      <section className="mt-10 flex-1">
        {stage === "upload" && (
          <div className="mx-auto max-w-2xl">
            <UploadZone
              onParsed={(parsed) => {
                setCsv(parsed);
                setStage("preview");
              }}
            />
          </div>
        )}

        {stage === "preview" && csv && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 animate-rise">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[var(--text-faint)]">
                  Source file
                </p>
                <h2 className="mt-1 font-mono text-lg text-signal">
                  {csv.fileName}
                </h2>
                <p className="mt-1 font-sans text-sm text-[var(--text-dim)]">
                  {csv.rows.length.toLocaleString()} rows ·{" "}
                  {csv.headers.length} columns detected — no AI has run yet.
                </p>
              </div>
              <div className="flex gap-3">
                <Button variant="ghost" onClick={reset}>
                  ← Change file
                </Button>
                <Button
                  onClick={() => {
                    // Phase 4 wires this to the backend.
                    alert(
                      "Confirm → backend import lands in Phase 4."
                    );
                  }}
                >
                  Confirm & extract →
                </Button>
              </div>
            </div>

            <PreviewTable csv={csv} />
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}

function Header() {
  return (
    <header className="flex items-center justify-between border-b border-[var(--line)] pb-6 animate-rise">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--signal-dim)] bg-[var(--bg-elev)] text-signal">
          <span className="pulse-dot text-lg leading-none">◈</span>
        </span>
        <div>
          <p className="font-mono text-sm font-semibold tracking-tight text-[var(--text)]">
            GrowEasy
            <span className="text-[var(--text-faint)]"> / </span>
            <span className="text-signal">lead-extraction</span>
          </p>
          <p className="font-sans text-xs text-[var(--text-faint)]">
            AI CSV importer → CRM
          </p>
        </div>
      </div>
      <a
        href="https://groweasy.ai"
        target="_blank"
        rel="noreferrer"
        className="hidden font-mono text-xs text-[var(--text-dim)] transition-colors hover:text-signal sm:block"
      >
        groweasy.ai ↗
      </a>
    </header>
  );
}

function StepRail({ stage }: { stage: Stage }) {
  const steps = [
    { key: "upload", label: "Upload" },
    { key: "preview", label: "Preview" },
    { key: "extract", label: "Extract" },
    { key: "result", label: "Result" },
  ];
  const activeIndex = stage === "upload" ? 0 : 1;

  return (
    <nav className="mt-8 flex items-center gap-2 animate-rise">
      {steps.map((s, i) => {
        const done = i < activeIndex;
        const active = i === activeIndex;
        return (
          <div key={s.key} className="flex flex-1 items-center gap-2">
            <div
              className={`flex items-center gap-2.5 whitespace-nowrap font-mono text-xs ${
                active
                  ? "text-signal"
                  : done
                    ? "text-[var(--text-dim)]"
                    : "text-[var(--text-faint)]"
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] ${
                  active
                    ? "border-[var(--signal)] bg-[var(--signal)]/10"
                    : done
                      ? "border-[var(--signal-dim)] text-[var(--signal-dim)]"
                      : "border-[var(--line-bright)]"
                }`}
              >
                {done ? "✓" : String(i + 1).padStart(2, "0").slice(-1)}
              </span>
              <span className="hidden sm:inline">{s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <div className="h-px flex-1 bg-[var(--line)]">
                <div
                  className="h-px bg-[var(--signal-dim)] transition-all duration-500"
                  style={{ width: done ? "100%" : "0%" }}
                />
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function Footer() {
  return (
    <footer className="mt-12 border-t border-[var(--line)] pt-6">
      <p className="font-mono text-xs text-[var(--text-faint)]">
        Parsing runs in your browser · extraction runs server-side on confirm
      </p>
    </footer>
  );
}
