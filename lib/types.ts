export type EmailInput = {
  senderName: string;
  senderEmail: string;
  subject: string;
  body: string;
};

export type RiskCategory = "senderRisk" | "linkRisk" | "languageRisk" | "requestRisk" | "channelRisk";

export type SignalCategory = RiskCategory | "combo";

export type CategoryScores = Record<RiskCategory, number>;

export type Verdict = "Low risk" | "Review carefully" | "Suspicious" | "Likely phishing";

export type HighlightField = keyof EmailInput;

export type HighlightSeverity = "low" | "medium" | "high";

export type HighlightItem = {
  field: HighlightField;
  text: string;
  reason: string;
  severity: HighlightSeverity;
};

export type DetectedSignal = {
  id: string;
  label: string;
  reason: string;
  category: SignalCategory;
  scoreImpact: number;
  severity: HighlightSeverity;
  field?: HighlightField;
  text?: string;
};

export type SuspiciousLink = {
  url: string;
  domain: string;
  reason: string;
  shortened: boolean;
  scoreImpact: number;
};

export type RuleAnalysis = {
  score: number;
  verdict: Verdict;
  categoryScores: CategoryScores;
  comboBonus: number;
  senderDomain: string;
  senderDomainAssessment: string;
  suspiciousKeywords: string[];
  extractedLinks: string[];
  extractedPhoneNumbers: string[];
  suspiciousLinks: SuspiciousLink[];
  signals: DetectedSignal[];
  highlights: HighlightItem[];
};

export type AiExplanation = {
  summary: string;
  topRedFlags: string[];
  recommendation: string;
  fallback: boolean;
  model: string;
};

export type ScanRecord = {
  id: string;
  createdAt: string;
  input: EmailInput;
  analysis: RuleAnalysis;
  ai: AiExplanation | null;
};

export type SampleEmail = {
  id: string;
  title: string;
  category: string;
  scenario: string;
  preview: string;
  input: EmailInput;
};
