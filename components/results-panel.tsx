"use client";

import { HighlightedText } from "@/components/highlighted-text";
import { ScoreRing } from "@/components/score-ring";
import { ScanRecord } from "@/lib/types";
import { cx, formatTimestamp } from "@/lib/utils";

type ResultsPanelProps = {
  scan: ScanRecord | null;
  isGeneratingAi: boolean;
  onRequestAi: (scan: ScanRecord) => Promise<void>;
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

function fieldValue(value: string) {
  return value || "No value provided.";
}

export function ResultsPanel({ scan, isGeneratingAi, onRequestAi }: ResultsPanelProps) {
  if (!scan) {
    return (
      <section className="panel p-6 sm:p-7">
        <div className="eyebrow">Analysis Output</div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Results Console</h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
          Run a scan to get a stricter phishing score, numbered anomalies, highlighted suspicious text, and an
          optional AI explanation.
        </p>
      </section>
    );
  }

  const breakdown = [
    {
      label: "Sender risk",
      value: scan.analysis.categoryScores.senderRisk,
      max: 25
    },
    {
      label: "Link risk",
      value: scan.analysis.categoryScores.linkRisk,
      max: 25
    },
    {
      label: "Language pressure",
      value: scan.analysis.categoryScores.languageRisk,
      max: 15
    },
    {
      label: "Sensitive request",
      value: scan.analysis.categoryScores.requestRisk,
      max: 20
    },
    {
      label: "Channel risk",
      value: scan.analysis.categoryScores.channelRisk,
      max: 15
    }
  ];

  return (
    <section className="panel p-6 sm:p-7">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="eyebrow">Analysis Output</div>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Results Console</h2>
          <p className="mt-2 text-sm text-slate-300">
            Analysis completed {formatTimestamp(scan.createdAt)}.{" "}
            {scan.ai ? (
              <>
                AI explanation source:{" "}
                <span className="font-semibold text-slate-100">{scan.ai.fallback ? "deterministic fallback" : scan.ai.model}</span>
              </>
            ) : (
              <span className="font-semibold text-slate-100">Rule-based scan only</span>
            )}
          </p>
        </div>
        <span className={verdictChip(scan.analysis.verdict)}>{scan.analysis.verdict}</span>
      </div>

      <div className="mt-7 grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        <div className="space-y-6">
          <div className="panel-soft p-5 sm:p-6">
            <div className="rounded-[2rem] border border-white/10 bg-slate-950/45 px-5 py-6 text-center">
              <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Risk Score</p>
              <div className="mt-5 flex justify-center">
                <ScoreRing score={scan.analysis.score} />
              </div>
              <div className="mt-4 flex justify-center">
                <span className={verdictChip(scan.analysis.verdict)}>{scan.analysis.verdict}</span>
              </div>
            </div>

            <div className="mt-6 w-full space-y-4">
              {breakdown.map((item) => {
                const width = `${(item.value / item.max) * 100}%`;
                const tone =
                  item.value >= item.max * 0.66
                    ? "bg-orange-400"
                    : item.value >= item.max * 0.4
                      ? "bg-amber-400"
                      : item.value > 0
                        ? "bg-sky-400"
                        : "bg-slate-700";

                return (
                  <div key={item.label}>
                    <div className="mb-2 flex items-center justify-between text-sm text-slate-200">
                      <span>{item.label}</span>
                      <span className="font-semibold text-white">
                        {item.value}/{item.max}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                      <div className={cx("h-full rounded-full shadow-[0_0_18px_rgba(255,255,255,0.08)]", tone)} style={{ width }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Sender Review</p>
                <p className="mt-2 text-sm leading-7 text-slate-200">{scan.analysis.senderDomainAssessment}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Combo Boost</p>
                <p className="mt-2 text-3xl font-semibold text-white">+{scan.analysis.comboBonus}</p>
                <p className="mt-2 text-sm leading-7 text-slate-300">
                  Extra score added when multiple phishing behaviors reinforce each other.
                </p>
              </div>
            </div>
          </div>

          <div className="panel-soft p-5 sm:p-6">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Detected Anomalies</p>
            {scan.analysis.signals.length === 0 ? (
              <p className="mt-3 text-sm leading-7 text-slate-300">No strong anomalies were triggered by the current rules.</p>
            ) : (
              <ol className="mt-4 space-y-3">
                {scan.analysis.signals.map((signal, index) => (
                  <li
                    key={signal.id}
                    className="rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-4 text-sm leading-7 text-slate-200"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-base font-semibold text-white">{index + 1}.</span>
                      <span className="font-semibold text-white">{signal.label}</span>
                      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.18em] text-slate-300">
                        +{signal.scoreImpact}
                      </span>
                    </div>
                    <p className="mt-2 text-slate-300">{signal.reason}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {scan.ai ? (
            <div className="panel-soft p-5 sm:p-6">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">AI Summary</p>
              <p className="mt-3 text-base leading-8 text-slate-100">{scan.ai.summary}</p>

              <div className="mt-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Top 3 Red Flags</p>
                <div className="mt-3 space-y-3">
                  {scan.ai.topRedFlags.map((flag, index) => (
                    <div
                      key={`${index}-${flag}`}
                      className="rounded-2xl border border-orange-300/15 bg-orange-400/10 px-4 py-3 text-sm leading-7 text-orange-50"
                    >
                      {index + 1}. {flag}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-emerald-300/15 bg-emerald-400/10 px-4 py-4">
                <p className="text-xs uppercase tracking-[0.2em] text-emerald-100/80">Recommendation</p>
                <p className="mt-2 text-sm leading-7 text-emerald-50">{scan.ai.recommendation}</p>
              </div>
            </div>
          ) : (
            <div className="panel-soft p-5 sm:p-6">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">AI Follow-Up</p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-white">Add the AI explanation only when you want it</h3>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                The rule-based result is ready now. If you want a plain-English summary and recommendation, run the
                optional AI follow-up on this same scan.
              </p>
              <button
                type="button"
                onClick={() => void onRequestAi(scan)}
                disabled={isGeneratingAi}
                className="mt-5 inline-flex items-center justify-center rounded-full bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isGeneratingAi ? "Generating AI Follow-Up..." : "Analyze Further with AI"}
              </button>
            </div>
          )}

          <div className="panel-soft p-5 sm:p-6">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Highlighted Email</p>

            <div className="mt-4 space-y-4">
              <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Sender Name</p>
                <div className="mt-2">
                  <HighlightedText
                    text={fieldValue(scan.input.senderName)}
                    highlights={scan.analysis.highlights.filter((highlight) => highlight.field === "senderName")}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Sender Email</p>
                <div className="mt-2">
                  <HighlightedText
                    text={fieldValue(scan.input.senderEmail)}
                    highlights={scan.analysis.highlights.filter((highlight) => highlight.field === "senderEmail")}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Subject</p>
                <div className="mt-2">
                  <HighlightedText
                    text={fieldValue(scan.input.subject)}
                    highlights={scan.analysis.highlights.filter((highlight) => highlight.field === "subject")}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Body</p>
                <div className="mt-2">
                  <HighlightedText
                    text={fieldValue(scan.input.body)}
                    highlights={scan.analysis.highlights.filter((highlight) => highlight.field === "body")}
                  />
                </div>
              </div>
            </div>

            {scan.analysis.extractedPhoneNumbers.length > 0 ? (
              <div className="mt-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Flagged Phone Numbers</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {scan.analysis.extractedPhoneNumbers.map((phoneNumber) => (
                    <span
                      key={phoneNumber}
                      className="rounded-full border border-amber-300/20 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-100"
                    >
                      {phoneNumber}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {scan.analysis.suspiciousLinks.length > 0 ? (
              <div className="mt-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Flagged Links</p>
                <div className="mt-3 space-y-3">
                  {scan.analysis.suspiciousLinks.map((link) => (
                    <div key={link.url} className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                      <p className="break-all text-sm font-semibold text-white">{link.url}</p>
                      <p className="mt-2 text-sm leading-7 text-slate-300">{link.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
