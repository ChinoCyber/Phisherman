"use client";

import { useState } from "react";

import { ResultsPanel } from "@/components/results-panel";
import { EmailInput, ScanRecord } from "@/lib/types";

const EMPTY_FORM: EmailInput = {
  senderName: "",
  senderEmail: "",
  subject: "",
  body: ""
};

export function AnalyzerDashboard() {
  const [form, setForm] = useState<EmailInput>(EMPTY_FORM);
  const [activeScan, setActiveScan] = useState<ScanRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [wantsAi, setWantsAi] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [error, setError] = useState("");

  function updateField(field: keyof EmailInput, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value
    }));
  }

  function clearForm() {
    setForm(EMPTY_FORM);
    setError("");
  }

  async function handleAnalyze(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...form,
          includeAi: wantsAi
        })
      });

      const payload = (await response.json()) as {
        error?: string;
        scan?: ScanRecord;
      };

      if (!response.ok || !payload.scan) {
        throw new Error(payload.error || "Unable to analyze this email.");
      }

      setActiveScan(payload.scan);
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Unable to analyze this email.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGenerateAi(scan: ScanRecord) {
    setIsGeneratingAi(true);
    setError("");

    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(scan.input)
      });

      const payload = (await response.json()) as {
        error?: string;
        scan?: ScanRecord;
        ai?: ScanRecord["ai"];
        analysis?: ScanRecord["analysis"];
      };

      if (!response.ok || !payload.ai || !payload.analysis) {
        throw new Error(payload.error || "Unable to generate AI follow-up right now.");
      }

      const ai = payload.ai;
      const analysis = payload.analysis;

      setActiveScan((current) => {
        if (!current || current.id !== scan.id) {
          return current;
        }

        return {
          ...current,
          analysis,
          ai
        };
      });
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Unable to generate AI follow-up right now.");
    } finally {
      setIsGeneratingAi(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-[1500px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="panel overflow-hidden px-6 py-7 sm:px-8 sm:py-9">
        <div className="max-w-4xl">
          <div className="eyebrow">Student Email Defense</div>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Phisherman finds the anomalies that student phishing emails rely on.
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-slate-300">
            Paste whatever parts of the message you have. The analyzer scores sender, links, pressure language,
            sensitive requests, and off-platform contact behavior before generating a plain-English explanation.
          </p>
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_0.85fr]">
        <div className="space-y-6">
          <section className="panel p-6 sm:p-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="eyebrow">Analyzer</div>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Paste Email Details</h2>
                <p className="mt-2 text-sm leading-7 text-slate-300">
                  Any field can be left blank. Phisherman will analyze whatever evidence is available.
                </p>
              </div>

              <button
                type="button"
                onClick={clearForm}
                className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-white/20 hover:bg-white/10"
              >
                Clear Form
              </button>
            </div>

            <form className="mt-6 space-y-5" onSubmit={handleAnalyze}>
              <div className="grid gap-5 md:grid-cols-2">
                <label>
                  <span className="mini-label">Sender Name</span>
                  <input
                    className="input-shell"
                    maxLength={120}
                    value={form.senderName}
                    onChange={(event) => updateField("senderName", event.target.value)}
                    placeholder="University IT Help Desk"
                    autoComplete="off"
                  />
                </label>

                <label>
                  <span className="mini-label">Sender Email</span>
                  <input
                    className="input-shell"
                    maxLength={180}
                    value={form.senderEmail}
                    onChange={(event) => updateField("senderEmail", event.target.value)}
                    placeholder="security@example.com"
                    autoComplete="off"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mini-label">Subject</span>
                <input
                  className="input-shell"
                  maxLength={220}
                  value={form.subject}
                  onChange={(event) => updateField("subject", event.target.value)}
                  placeholder="Password Reset Required"
                  autoComplete="off"
                />
              </label>

              <label className="block">
                <span className="mini-label">Email Body</span>
                <textarea
                  className="input-shell min-h-[240px] resize-y"
                  maxLength={12000}
                  value={form.body}
                  onChange={(event) => updateField("body", event.target.value)}
                  placeholder="Paste the full email body here..."
                />
              </label>

              <div className="rounded-3xl border border-white/10 bg-slate-950/40 p-4">
                <p className="text-sm font-semibold text-white">Analysis Mode</p>
                <p className="mt-2 text-sm leading-7 text-slate-300">
                  Start with the rules engine only, or include AI in the first pass. You can also add AI later from
                  the results panel.
                </p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setWantsAi(false)}
                    className={
                      wantsAi
                        ? "rounded-3xl border border-white/10 bg-slate-950/35 px-4 py-4 text-left transition hover:border-white/20 hover:bg-white/5"
                        : "rounded-3xl border border-sky-300/40 bg-sky-400/10 px-4 py-4 text-left shadow-[0_0_0_1px_rgba(125,211,252,0.18)]"
                    }
                  >
                    <p className="text-sm font-semibold text-white">Rules Only</p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      Fast deterministic scan without generating an AI summary yet.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWantsAi(true)}
                    className={
                      wantsAi
                        ? "rounded-3xl border border-sky-300/40 bg-sky-400/10 px-4 py-4 text-left shadow-[0_0_0_1px_rgba(125,211,252,0.18)]"
                        : "rounded-3xl border border-white/10 bg-slate-950/35 px-4 py-4 text-left transition hover:border-white/20 hover:bg-white/5"
                    }
                  >
                    <p className="text-sm font-semibold text-white">Rules + AI</p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      Run the normal scan and immediately add the AI explanation layer.
                    </p>
                  </button>
                </div>
              </div>

              {error ? (
                <div className="rounded-2xl border border-orange-300/20 bg-orange-400/10 px-4 py-3 text-sm text-orange-50">
                  {error}
                </div>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center rounded-full bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting ? "Scanning..." : wantsAi ? "Analyze with AI" : "Analyze Email"}
                </button>
                <p className="text-sm text-slate-400">
                  The API key stays server-side. Email scans are not saved, and AI is optional.
                </p>
              </div>
            </form>
          </section>

          <ResultsPanel scan={activeScan} isGeneratingAi={isGeneratingAi} onRequestAi={handleGenerateAi} />
        </div>
      </div>
    </main>
  );
}
