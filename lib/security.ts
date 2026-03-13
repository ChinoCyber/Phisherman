import { EmailInput, ScanRecord } from "@/lib/types";
import { escapeRegExp } from "@/lib/utils";

const CONTROL_CHAR_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN = /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g;
const STUDENT_ID_PATTERN =
  /\b(?:student\s*(?:id|number)|sid|school\s*id|employee\s*id|applicant\s*id)\s*[:#-]?\s*[A-Z0-9-]{4,}\b/gi;
const GENERIC_LONG_ID_PATTERN = /\b\d{7,}\b/g;
const GREETING_NAME_PATTERN = /\b(?:dear|hello|hi)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?/g;

export const INPUT_LIMITS = {
  senderName: 120,
  senderEmail: 180,
  subject: 220,
  body: 12000,
  total: 13000
} as const;

function sanitizeField(value: unknown, maxLength: number) {
  if (typeof value !== "string") {
    return "";
  }

  return value.replace(CONTROL_CHAR_PATTERN, "").replace(/\r\n?/g, "\n").trim().slice(0, maxLength);
}

export function parseAnalyzeInput(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return {
      error: "Paste at least one email field before running analysis."
    };
  }

  const candidate = payload as Record<string, unknown>;
  const input: EmailInput = {
    senderName: sanitizeField(candidate.senderName, INPUT_LIMITS.senderName),
    senderEmail: sanitizeField(candidate.senderEmail, INPUT_LIMITS.senderEmail),
    subject: sanitizeField(candidate.subject, INPUT_LIMITS.subject),
    body: sanitizeField(candidate.body, INPUT_LIMITS.body)
  };

  const totalLength = input.senderName.length + input.senderEmail.length + input.subject.length + input.body.length;

  if (totalLength === 0) {
    return {
      error: "Paste at least one email field before running analysis."
    };
  }

  if (totalLength > INPUT_LIMITS.total) {
    return {
      error: "This email is too large for the MVP analyzer. Shorten it and try again."
    };
  }

  return { input };
}

function maskEmail(address: string) {
  const [localPart, domain] = address.split("@");

  if (!localPart || !domain) {
    return "[redacted email]";
  }

  const safePrefix = localPart[0] ?? "";
  return `${safePrefix}***@${domain}`;
}

function redactString(value: string, customNames: string[]) {
  let redacted = value;

  redacted = redacted.replace(EMAIL_PATTERN, (match) => maskEmail(match));
  redacted = redacted.replace(PHONE_PATTERN, "[redacted phone]");
  redacted = redacted.replace(STUDENT_ID_PATTERN, "[redacted student id]");
  redacted = redacted.replace(GENERIC_LONG_ID_PATTERN, "[redacted id]");
  redacted = redacted.replace(GREETING_NAME_PATTERN, (match) => `${match.split(/\s+/)[0]} [redacted name]`);

  for (const name of customNames) {
    const normalized = name.trim();

    if (normalized.length < 3) {
      continue;
    }

    redacted = redacted.replace(new RegExp(escapeRegExp(normalized), "gi"), "[redacted name]");
  }

  return redacted;
}

function redactUnknown(value: unknown, customNames: string[]): unknown {
  if (typeof value === "string") {
    return redactString(value, customNames);
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactUnknown(item, customNames));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, redactUnknown(nested, customNames)])
    );
  }

  return value;
}

export function redactScanForStorage(scan: ScanRecord) {
  const customNames = [scan.input.senderName].filter(Boolean);
  return redactUnknown(scan, customNames) as ScanRecord;
}

export function extractPhoneNumbers(text: string) {
  return Array.from(new Set(text.match(PHONE_PATTERN) ?? []));
}

