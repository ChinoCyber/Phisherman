import "server-only";

import OpenAI from "openai";

import { AiExplanation, EmailInput, RuleAnalysis } from "@/lib/types";

function buildFallbackExplanation(analysis: RuleAnalysis): AiExplanation {
  const topSignals = analysis.signals.slice(0, 3);
  const score = analysis.score;

  let summary =
    "This email has a low phishing score right now, but unexpected requests should still be checked through a trusted source.";
  let recommendation = "If anything feels off, confirm through your school portal or an official website you type yourself.";

  if (score >= 70) {
    summary =
      "This message shows several strong phishing indicators, including risky sender details, manipulative language, or requests for sensitive information.";
    recommendation =
      "Do not click links, do not reply, and report the message to your school IT or security team before deleting it.";
  } else if (score >= 45) {
    summary =
      "This message contains enough suspicious signals that it should be treated carefully until the sender and request are independently verified.";
    recommendation =
      "Avoid interacting with the email until you verify it through a trusted school, employer, or carrier website.";
  } else if (score >= 20) {
    summary =
      "This message is not clearly safe and includes enough risk signals that it deserves a manual review before you trust it.";
    recommendation =
      "Pause before responding and verify the sender or request through a trusted official path.";
  }

  return {
    summary,
    topRedFlags: topSignals.map((signal) => signal.reason).slice(0, 3),
    recommendation,
    fallback: true,
    model: "deterministic-fallback"
  };
}

function coerceExplanation(raw: string, fallback: AiExplanation) {
  const cleaned = raw.trim().replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
  const jsonStart = cleaned.indexOf("{");
  const jsonEnd = cleaned.lastIndexOf("}");

  if (jsonStart === -1 || jsonEnd === -1 || jsonEnd <= jsonStart) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1)) as {
      summary?: string;
      topRedFlags?: string[];
      recommendation?: string;
    };

    if (
      typeof parsed.summary !== "string" ||
      typeof parsed.recommendation !== "string" ||
      !Array.isArray(parsed.topRedFlags)
    ) {
      return fallback;
    }

    return {
      summary: parsed.summary.trim(),
      topRedFlags: parsed.topRedFlags.filter((item): item is string => typeof item === "string").slice(0, 3),
      recommendation: parsed.recommendation.trim(),
      fallback: false,
      model: process.env.OPENAI_MODEL || "gpt-5-mini"
    };
  } catch {
    return fallback;
  }
}

export async function generateAiExplanation(input: EmailInput, analysis: RuleAnalysis) {
  const fallback = buildFallbackExplanation(analysis);
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-5-mini";

  if (!apiKey) {
    return fallback;
  }

  const client = new OpenAI({ apiKey });

  try {
    const response = await client.responses.create({
      model,
      max_output_tokens: 350,
      instructions:
        "You are a concise phishing analyst for students. Use the provided rule-based findings. Return raw JSON only with keys summary, topRedFlags, and recommendation. summary must be 1-2 sentences. topRedFlags must contain exactly 3 short strings. recommendation must be one plain-English sentence. Do not add markdown or extra keys.",
      input: JSON.stringify(
        {
          email: input,
          rulesEngine: {
            score: analysis.score,
            verdict: analysis.verdict,
            categoryScores: analysis.categoryScores,
            suspiciousKeywords: analysis.suspiciousKeywords,
            suspiciousLinks: analysis.suspiciousLinks,
            signals: analysis.signals.slice(0, 8).map((signal) => ({
              label: signal.label,
              reason: signal.reason,
              scoreImpact: signal.scoreImpact
            }))
          }
        },
        null,
        2
      )
    });

    return coerceExplanation(response.output_text || "", fallback);
  } catch {
    return fallback;
  }
}
