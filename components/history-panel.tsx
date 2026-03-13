"use client";

import { ScanRecord } from "@/lib/types";
import { cx, formatTimestamp } from "@/lib/utils";

type HistoryPanelProps = {
  history: ScanRecord[];
  activeId?: string;
  onSelect: (scan: ScanRecord) => void;
};

function verdictChip(verdict: ScanRecord["analysis"]["verdict"]) {
  if (verdict === "Likely phishing") {
    return "risk-chip-danger";
  }

  if (verdict === "Suspicious") {
    return "risk-chip-warn";
  }

  if (verdict === "Review carefully") {
    return "risk-chip-review";
  }

  return "risk-chip-safe";
}

export function HistoryPanel({ history, activeId, onSelect }: HistoryPanelProps) {
  return (
    <section className="panel p-5 sm:p-6">
      <div>
        <div className="eyebrow">Saved Scans</div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">History</h2>
        <p className="mt-2 max-w-sm text-sm text-slate-300">
          History entries are redacted before storage so the local log is safer to keep around.
        </p>
      </div>

      <div className="mt-5 space-y-3">
        {history.length === 0 ? (
          <div className="panel-soft px-4 py-5 text-sm text-slate-300">
            No scans yet. Run an analysis to start your local case history.
          </div>
        ) : (
          history.map((scan) => (
            <button
              key={scan.id}
              type="button"
              onClick={() => onSelect(scan)}
              className={cx(
                "w-full rounded-3xl border px-4 py-4 text-left transition",
                scan.id === activeId
                  ? "border-sky-300/40 bg-sky-400/10 shadow-[0_0_0_1px_rgba(125,211,252,0.18)]"
                  : "border-white/10 bg-slate-950/35 hover:border-white/20 hover:bg-white/5"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{scan.input.subject}</p>
                  <p className="mt-1 truncate text-xs uppercase tracking-[0.18em] text-slate-400">
                    {scan.input.senderEmail}
                  </p>
                </div>
                <span className={verdictChip(scan.analysis.verdict)}>{scan.analysis.score}</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-300">
                <span>{scan.analysis.verdict}</span>
                <span>{formatTimestamp(scan.createdAt)}</span>
              </div>
            </button>
          ))
        )}
      </div>
    </section>
  );
}
