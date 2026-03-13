import { CategoryScores, HighlightSeverity, Verdict } from "@/lib/types";

export const CATEGORY_CAPS: CategoryScores = {
  senderRisk: 25,
  linkRisk: 25,
  languageRisk: 15,
  requestRisk: 20,
  channelRisk: 15
};

export const EMPTY_CATEGORY_SCORES: CategoryScores = {
  senderRisk: 0,
  linkRisk: 0,
  languageRisk: 0,
  requestRisk: 0,
  channelRisk: 0
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function dedupe<T>(values: T[]) {
  return Array.from(new Set(values));
}

export function getVerdict(score: number): Verdict {
  if (score >= 70) {
    return "Likely phishing";
  }

  if (score >= 45) {
    return "Suspicious";
  }

  if (score >= 20) {
    return "Review carefully";
  }

  return "Low risk";
}

export function getSeverityFromPoints(points: number): HighlightSeverity {
  if (points >= 12) {
    return "high";
  }

  if (points >= 7) {
    return "medium";
  }

  return "low";
}

export function extractEmailDomain(senderEmail: string) {
  const match = senderEmail.trim().toLowerCase().match(/@([a-z0-9.-]+\.[a-z]{2,})$/i);
  return match ? match[1] : "";
}

export function extractUrls(text: string) {
  const matches = text.match(/\b(?:https?:\/\/|www\.|bit\.ly\/|tinyurl\.com\/|t\.co\/|cutt\.ly\/|rebrand\.ly\/)[^\s<>"')]+/gi) ?? [];
  return dedupe(matches.map((match) => match.replace(/[),.;]+$/, "")));
}

export function getUrlDomain(url: string) {
  try {
    const candidate = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    return new URL(candidate).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function isIpAddress(value: string) {
  return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(value);
}

export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function formatTimestamp(value: string) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    }).format(new Date(value));
  } catch {
    return value;
  }
}
