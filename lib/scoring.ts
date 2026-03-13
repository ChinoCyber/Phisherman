import {
  CategoryScores,
  DetectedSignal,
  EmailInput,
  HighlightItem,
  HighlightSeverity,
  RiskCategory,
  RuleAnalysis,
  SignalCategory,
  SuspiciousLink
} from "@/lib/types";
import { extractPhoneNumbers } from "@/lib/security";
import {
  CATEGORY_CAPS,
  EMPTY_CATEGORY_SCORES,
  clamp,
  dedupe,
  escapeRegExp,
  extractEmailDomain,
  extractUrls,
  getSeverityFromPoints,
  getUrlDomain,
  getVerdict,
  isIpAddress
} from "@/lib/utils";

const FREE_EMAIL_PROVIDERS = new Set([
  "gmail.com",
  "outlook.com",
  "hotmail.com",
  "yahoo.com",
  "aol.com",
  "icloud.com",
  "protonmail.com"
]);

const SHORTENER_DOMAINS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "cutt.ly",
  "rebrand.ly",
  "ow.ly",
  "tiny.one"
]);

const SUSPICIOUS_TLDS = [".xyz", ".top", ".click", ".info", ".support", ".work", ".live", ".site"];

const SHIPPING_DOMAIN_RULES = [
  { name: "UPS", matcher: /\bups\b/i, domains: ["ups.com"] },
  { name: "FedEx", matcher: /\bfedex\b/i, domains: ["fedex.com"] },
  { name: "USPS", matcher: /\busps\b/i, domains: ["usps.com"] },
  { name: "DHL", matcher: /\bdhl\b/i, domains: ["dhl.com"] }
];

const SUSPICIOUS_KEYWORDS = [
  "student id",
  "full name",
  "verify account",
  "password",
  "mfa code",
  "urgent",
  "deactivation",
  "suspension",
  "financial aid",
  "help desk",
  "whatsapp",
  "telegram",
  "text this number",
  "call this number",
  "package delivery",
  "microsoft 365"
];

type FieldMatch = {
  field: keyof EmailInput;
  text: string;
};

function hasSuspiciousTld(domain: string) {
  return SUSPICIOUS_TLDS.some((suffix) => domain.endsWith(suffix));
}

function domainMatches(domain: string, trustedDomains: string[]) {
  return trustedDomains.some((trustedDomain) => {
    if (trustedDomain.startsWith(".")) {
      return domain.endsWith(trustedDomain);
    }

    return domain === trustedDomain || domain.endsWith(`.${trustedDomain}`);
  });
}

function firstMatch(pattern: RegExp, input: EmailInput): FieldMatch | undefined {
  const fields: Array<keyof EmailInput> = ["subject", "body", "senderName", "senderEmail"];

  for (const field of fields) {
    const match = input[field].match(pattern);

    if (match?.[0]) {
      return {
        field,
        text: match[0]
      };
    }
  }

  return undefined;
}

function summarizeSenderDomain(domain: string, signals: DetectedSignal[]) {
  const senderSignals = signals.filter((signal) => signal.category === "senderRisk");

  if (!domain) {
    return "The sender address is malformed, which is already a credibility issue.";
  }

  if (senderSignals.length === 0) {
    return `The sender domain ${domain} does not trigger a major impersonation or spoofing rule on its own.`;
  }

  return senderSignals[0].reason;
}

function dedupeHighlights(highlights: HighlightItem[]) {
  return dedupe(highlights.map((highlight) => JSON.stringify(highlight))).map((entry) =>
    JSON.parse(entry) as HighlightItem
  );
}

export function analyzeEmail(input: EmailInput): RuleAnalysis {
  const cleanInput: EmailInput = {
    senderName: input.senderName.trim(),
    senderEmail: input.senderEmail.trim(),
    subject: input.subject.trim(),
    body: input.body.trim()
  };

  const categoryScores: CategoryScores = { ...EMPTY_CATEGORY_SCORES };
  const signals: DetectedSignal[] = [];
  const highlights: HighlightItem[] = [];
  const suspiciousLinks: SuspiciousLink[] = [];
  const suspiciousKeywords = new Set<string>();
  let comboBonus = 0;

  const senderDomain = extractEmailDomain(cleanInput.senderEmail);
  const combinedText =
    `${cleanInput.senderName} ${cleanInput.senderEmail} ${cleanInput.subject} ${cleanInput.body}`.toLowerCase();
  const extractedLinks = extractUrls(`${cleanInput.subject}\n${cleanInput.body}`);
  const extractedPhoneNumbers = extractPhoneNumbers(`${cleanInput.subject}\n${cleanInput.body}`);
  const extractedLinkDomains = extractedLinks.map((url) => getUrlDomain(url)).filter(Boolean);

  const claimsUniversitySupport =
    /\b(university|college|campus|student portal|school help desk|it help desk|campus it|student services|mailbox|webmail)\b/i.test(
      combinedText
    );
  const claimsFinancialAid =
    /\b(financial aid|fafsa|student aid|scholarship office|grant office|bursar|registrar)\b/i.test(combinedText);
  const claimsMicrosoft365 = /\b(microsoft 365|office 365|outlook|onedrive|mfa)\b/i.test(combinedText);
  const claimsHRPayroll = /\b(hr|human resources|payroll|benefits|direct deposit)\b/i.test(combinedText);
  const claimsShipping = /\b(package|parcel|delivery|tracking|mailroom|shipping)\b/i.test(combinedText);
  const claimsBank = /\b(bank|credit union|card services|payment center)\b/i.test(combinedText);
  const claimsRecruiter =
    /\b(recruiter|recruiting team|career services|hiring manager|internship)\b/i.test(combinedText);

  const identityInfoMatch = firstMatch(
    /\b(student id|student number|school email|email address|full name|legal name|username|login)\b/i,
    cleanInput
  );
  const credentialMatch = firstMatch(
    /\b(password|passcode|verification code|mfa code|multi-factor code|duo code)\b/i,
    cleanInput
  );
  const paymentMatch = firstMatch(
    /\b(processing fee|payment|gift card|wire transfer|crypto|redelivery charge|deposit)\b/i,
    cleanInput
  );
  const sensitiveDataMatch = firstMatch(
    /\b(social security number|ssn|banking information|direct deposit|routing number|credit card)\b/i,
    cleanInput
  );
  const verifyAccountMatch = firstMatch(/\b(verify account|confirm account|validate account|account verification)\b/i, cleanInput);
  const urgentMatch = firstMatch(/\b(immediately|urgent|today|now|asap|final notice|right away)\b/i, cleanInput);
  const threatMatch = firstMatch(
    /\b(deactivation|deactivated|suspension|suspended|account closure|close your account|lost access|disable|disabled|locked)\b/i,
    cleanInput
  );
  const accountProblemMatch = firstMatch(
    /\b(account issue|account problem|mailbox issue|portal issue|password reset|security alert)\b/i,
    cleanInput
  );
  const unofficialChannelMatch = firstMatch(
    /\b(text (?:us|this number|me)|call (?:us|this number)|whatsapp|telegram|sms|phone call|mobile number|cell phone)\b/i,
    cleanInput
  );
  const qrCodeMatch = firstMatch(/\b(qr code|scan the code)\b/i, cleanInput);
  const officialPortalMatch = firstMatch(/\b(portal|official website|student account center|my account)\b/i, cleanInput);

  const hasOfficialSchoolPath = senderDomain.endsWith(".edu") || extractedLinkDomains.some((domain) => domain.endsWith(".edu"));
  const hasOfficialMicrosoftPath =
    domainMatches(senderDomain, ["microsoft.com", "microsoftonline.com", "office.com"]) ||
    extractedLinkDomains.some((domain) =>
      domainMatches(domain, ["microsoft.com", "microsoftonline.com", "office.com"])
    );
  const hasOfficialAidPath =
    domainMatches(senderDomain, [".edu", "studentaid.gov", "ed.gov"]) ||
    extractedLinkDomains.some((domain) => domainMatches(domain, [".edu", "studentaid.gov", "ed.gov"]));
  const hasOfficialShippingPath =
    extractedLinkDomains.some((domain) =>
      SHIPPING_DOMAIN_RULES.some((rule) => domainMatches(domain, rule.domains))
    ) || SHIPPING_DOMAIN_RULES.some((rule) => rule.matcher.test(cleanInput.senderName) && domainMatches(senderDomain, rule.domains));

  const hasOfficialPath =
    hasOfficialSchoolPath || hasOfficialMicrosoftPath || hasOfficialAidPath || hasOfficialShippingPath || Boolean(officialPortalMatch && extractedLinkDomains.length > 0);

  function applyScore(category: RiskCategory, desiredPoints: number) {
    const nextValue = Math.min(CATEGORY_CAPS[category], categoryScores[category] + desiredPoints);
    const added = nextValue - categoryScores[category];
    categoryScores[category] = nextValue;
    return added;
  }

  function applyCombo(points: number) {
    const nextValue = Math.min(30, comboBonus + points);
    const added = nextValue - comboBonus;
    comboBonus = nextValue;
    return added;
  }

  function addHighlight(field: keyof EmailInput, text: string, reason: string, severity: HighlightSeverity) {
    if (!text) {
      return;
    }

    const exists = highlights.some(
      (highlight) =>
        highlight.field === field &&
        highlight.text.toLowerCase() === text.toLowerCase() &&
        highlight.reason === reason
    );

    if (!exists) {
      highlights.push({
        field,
        text,
        reason,
        severity
      });
    }
  }

  function registerSignal(options: {
    label: string;
    reason: string;
    category: SignalCategory;
    points: number;
    field?: keyof EmailInput;
    text?: string;
    severity?: HighlightSeverity;
  }) {
    const actualPoints =
      options.category === "combo" ? applyCombo(options.points) : applyScore(options.category, options.points);

    if (actualPoints <= 0) {
      return;
    }

    const severity = options.severity ?? getSeverityFromPoints(actualPoints);

    signals.push({
      id: crypto.randomUUID(),
      label: options.label,
      reason: options.reason,
      category: options.category,
      scoreImpact: actualPoints,
      severity,
      field: options.field,
      text: options.text
    });

    if (options.field && options.text) {
      addHighlight(options.field, options.text, options.reason, severity);
    }
  }

  if (!senderDomain && cleanInput.senderEmail) {
    registerSignal({
      label: "Malformed sender address",
      reason: "The sender address is malformed, which is common in spoofed or rushed phishing messages.",
      category: "senderRisk",
      points: 10,
      field: "senderEmail",
      text: cleanInput.senderEmail,
      severity: "medium"
    });
  }

  if (senderDomain) {
    if (FREE_EMAIL_PROVIDERS.has(senderDomain) && (claimsUniversitySupport || claimsFinancialAid || claimsHRPayroll || claimsBank || claimsRecruiter || claimsShipping)) {
      registerSignal({
        label: "Free mailbox used for an official role",
        reason: `The sender uses ${senderDomain}, a free email provider, while claiming an official school, recruiter, payroll, banking, or shipping role.`,
        category: "senderRisk",
        points: 14,
        field: "senderEmail",
        text: cleanInput.senderEmail,
        severity: "high"
      });
    }

    if (hasSuspiciousTld(senderDomain)) {
      registerSignal({
        label: "High-risk domain suffix",
        reason: `The sender domain ${senderDomain} uses a top-level domain that frequently appears in phishing campaigns.`,
        category: "senderRisk",
        points: 8,
        field: "senderEmail",
        text: cleanInput.senderEmail,
        severity: "medium"
      });
    }

    if (/(secure|verify|login|support|mail|password|reset)/i.test(senderDomain) && !senderDomain.endsWith(".edu")) {
      registerSignal({
        label: "Scam-styled sender domain",
        reason: `The sender domain ${senderDomain} uses security-themed wording that often appears in fake account alerts.`,
        category: "senderRisk",
        points: 7,
        field: "senderEmail",
        text: cleanInput.senderEmail,
        severity: "medium"
      });
    }

    if (claimsUniversitySupport && !hasOfficialSchoolPath) {
      registerSignal({
        label: "University support impersonation",
        reason: `The email claims to be school or help desk related, but the sender and links do not show a trustworthy .edu path.`,
        category: "senderRisk",
        points: 18,
        field: cleanInput.senderEmail ? "senderEmail" : undefined,
        text: cleanInput.senderEmail || cleanInput.senderName,
        severity: "high"
      });
    }

    if (claimsMicrosoft365 && !hasOfficialMicrosoftPath) {
      registerSignal({
        label: "Microsoft 365 impersonation",
        reason: "The message references Microsoft 365 or account verification without a trusted Microsoft domain.",
        category: "senderRisk",
        points: 16,
        field: verifyAccountMatch?.field ?? "senderEmail",
        text: verifyAccountMatch?.text ?? cleanInput.senderEmail,
        severity: "high"
      });
    }

    if (claimsFinancialAid && !hasOfficialAidPath) {
      registerSignal({
        label: "Financial aid impersonation",
        reason: "The message claims financial aid, FAFSA, scholarship, or bursar authority without a trusted .edu or government path.",
        category: "senderRisk",
        points: 16,
        field: cleanInput.senderEmail ? "senderEmail" : verifyAccountMatch?.field,
        text: cleanInput.senderEmail || verifyAccountMatch?.text,
        severity: "high"
      });
    }

    if ((claimsHRPayroll || claimsBank) && (FREE_EMAIL_PROVIDERS.has(senderDomain) || hasSuspiciousTld(senderDomain))) {
      registerSignal({
        label: "Payroll or banking impersonation",
        reason: "The message claims payroll, HR, or banking authority from an untrustworthy sender domain.",
        category: "senderRisk",
        points: 15,
        field: "senderEmail",
        text: cleanInput.senderEmail,
        severity: "high"
      });
    }

    if (claimsRecruiter && (FREE_EMAIL_PROVIDERS.has(senderDomain) || hasSuspiciousTld(senderDomain) || /no interview/i.test(combinedText))) {
      registerSignal({
        label: "Recruiter impersonation",
        reason: "The internship or recruiter message uses a risky sender setup or unrealistic hiring language.",
        category: "senderRisk",
        points: 12,
        field: "senderEmail",
        text: cleanInput.senderEmail,
        severity: "medium"
      });
    }

    for (const shippingRule of SHIPPING_DOMAIN_RULES) {
      if (shippingRule.matcher.test(cleanInput.senderName) && !domainMatches(senderDomain, shippingRule.domains)) {
        registerSignal({
          label: `${shippingRule.name} brand mismatch`,
          reason: `The sender name references ${shippingRule.name}, but the sender domain is ${senderDomain} instead of an official ${shippingRule.name} domain.`,
          category: "senderRisk",
          points: 14,
          field: "senderEmail",
          text: cleanInput.senderEmail,
          severity: "high"
        });
      }
    }
  }

  for (const url of extractedLinks) {
    const domain = getUrlDomain(url);
    let linkPoints = 0;
    const reasons: string[] = [];

    if (SHORTENER_DOMAINS.has(domain)) {
      linkPoints += 12;
      reasons.push("uses a shortened link that hides the true destination");
    }

    if (isIpAddress(domain)) {
      linkPoints += 15;
      reasons.push("uses a raw IP address instead of a recognizable domain");
    }

    if (/^http:\/\//i.test(url)) {
      linkPoints += 6;
      reasons.push("uses plain HTTP instead of HTTPS");
    }

    if (domain.includes("xn--")) {
      linkPoints += 10;
      reasons.push("contains punycode, which can hide lookalike domains");
    }

    if (hasSuspiciousTld(domain)) {
      linkPoints += 8;
      reasons.push("uses a high-risk domain suffix");
    }

    if (/(login|verify|reset|secure|claim|payment|update|release|confirm)/i.test(url)) {
      linkPoints += 5;
      reasons.push("tries to move the reader into a verification, login, payment, or claim workflow");
    }

    if (senderDomain && domain && senderDomain !== domain && !domain.endsWith(`.${senderDomain}`)) {
      linkPoints += 4;
      reasons.push("does not match the sender domain");
    }

    const actualPoints = applyScore("linkRisk", Math.min(linkPoints, 18));

    if (actualPoints > 0) {
      const reason = `The link ${url} ${reasons.join(", ")}.`;

      suspiciousLinks.push({
        url,
        domain,
        reason,
        shortened: SHORTENER_DOMAINS.has(domain),
        scoreImpact: actualPoints
      });

      signals.push({
        id: crypto.randomUUID(),
        label: "Suspicious link",
        reason,
        category: "linkRisk",
        scoreImpact: actualPoints,
        severity: actualPoints >= 12 ? "high" : "medium",
        field: "body",
        text: url
      });

      addHighlight("body", url, reason, actualPoints >= 12 ? "high" : "medium");
    }
  }

  if (extractedLinks.length > 2) {
    registerSignal({
      label: "Multiple links",
      reason: "The email includes multiple links, which is common in lure-style phishing messages.",
      category: "linkRisk",
      points: 3,
      field: "body",
      text: extractedLinks[0]
    });
  }

  if (urgentMatch) {
    registerSignal({
      label: "Urgent language",
      reason: `The phrase "${urgentMatch.text}" pressures the recipient to act quickly.`,
      category: "languageRisk",
      points: 5,
      field: urgentMatch.field,
      text: urgentMatch.text
    });
  }

  if (threatMatch) {
    registerSignal({
      label: "Access threat",
      reason: `The phrase "${threatMatch.text}" threatens lost access or account punishment.`,
      category: "languageRisk",
      points: 6,
      field: threatMatch.field,
      text: threatMatch.text,
      severity: "high"
    });
  }

  if (accountProblemMatch) {
    registerSignal({
      label: "Account problem wording",
      reason: `The phrase "${accountProblemMatch.text}" frames the email as an account emergency.`,
      category: "languageRisk",
      points: 4,
      field: accountProblemMatch.field,
      text: accountProblemMatch.text
    });
  }

  if (verifyAccountMatch && !hasOfficialPath) {
    registerSignal({
      label: "Verification request without a trustworthy path",
      reason: `The phrase "${verifyAccountMatch.text}" asks for account verification without a trustworthy official domain or portal.`,
      category: "requestRisk",
      points: 10,
      field: verifyAccountMatch.field,
      text: verifyAccountMatch.text,
      severity: "high"
    });
  }

  if (identityInfoMatch) {
    registerSignal({
      label: "Identity information request",
      reason: `The message asks for "${identityInfoMatch.text}", which is sensitive identity information students should not send casually.`,
      category: "requestRisk",
      points: 10,
      field: identityInfoMatch.field,
      text: identityInfoMatch.text,
      severity: "high"
    });
  }

  if (credentialMatch) {
    registerSignal({
      label: "Credential request",
      reason: `The message references "${credentialMatch.text}", which is a frequent phishing target.`,
      category: "requestRisk",
      points: 12,
      field: credentialMatch.field,
      text: credentialMatch.text,
      severity: "high"
    });
  }

  if (paymentMatch) {
    registerSignal({
      label: "Payment request",
      reason: `The message requests "${paymentMatch.text}", which is risky in unsolicited email.`,
      category: "requestRisk",
      points: 10,
      field: paymentMatch.field,
      text: paymentMatch.text,
      severity: "medium"
    });
  }

  if (sensitiveDataMatch) {
    registerSignal({
      label: "Highly sensitive personal data request",
      reason: `The message references "${sensitiveDataMatch.text}", which is highly sensitive and should not be handed over through email.`,
      category: "requestRisk",
      points: 12,
      field: sensitiveDataMatch.field,
      text: sensitiveDataMatch.text,
      severity: "high"
    });
  }

  if (unofficialChannelMatch) {
    registerSignal({
      label: "Unofficial contact channel",
      reason: `The phrase "${unofficialChannelMatch.text}" pushes the conversation to text, phone, or chat instead of an official portal.`,
      category: "channelRisk",
      points: 10,
      field: unofficialChannelMatch.field,
      text: unofficialChannelMatch.text,
      severity: "high"
    });
  }

  if (extractedPhoneNumbers.length > 0) {
    registerSignal({
      label: "Phone number used as a response path",
      reason: "The email includes a phone number as a call-to-action instead of pointing to an official portal or site.",
      category: "channelRisk",
      points: 8,
      field: "body",
      text: extractedPhoneNumbers[0],
      severity: "medium"
    });
  }

  if (qrCodeMatch) {
    registerSignal({
      label: "QR code call-to-action",
      reason: `The phrase "${qrCodeMatch.text}" moves the user off-screen and into a harder-to-inspect channel.`,
      category: "channelRisk",
      points: 8,
      field: qrCodeMatch.field,
      text: qrCodeMatch.text,
      severity: "medium"
    });
  }

  if (claimsUniversitySupport && verifyAccountMatch && threatMatch) {
    registerSignal({
      label: "School support deactivation combo",
      reason: "The email combines school or help desk impersonation with account verification and deactivation pressure.",
      category: "combo",
      points: 12,
      field: verifyAccountMatch.field,
      text: verifyAccountMatch.text,
      severity: "high"
    });
  }

  if ((identityInfoMatch || credentialMatch || sensitiveDataMatch) && (unofficialChannelMatch || extractedPhoneNumbers.length > 0)) {
    registerSignal({
      label: "Identity request plus unofficial channel",
      reason: "The email requests identity or login information and pushes the user to text, call, or another unofficial channel.",
      category: "combo",
      points: 15,
      field: unofficialChannelMatch?.field ?? identityInfoMatch?.field ?? credentialMatch?.field ?? sensitiveDataMatch?.field,
      text: unofficialChannelMatch?.text ?? identityInfoMatch?.text ?? credentialMatch?.text ?? sensitiveDataMatch?.text,
      severity: "high"
    });
  }

  if (urgentMatch && accountProblemMatch && (unofficialChannelMatch || extractedPhoneNumbers.length > 0)) {
    registerSignal({
      label: "Urgent account issue plus off-platform contact",
      reason: "The email pairs urgency and an account problem with a request to move off the official platform.",
      category: "combo",
      points: 10,
      field: urgentMatch.field,
      text: urgentMatch.text,
      severity: "high"
    });
  }

  if ((claimsUniversitySupport || claimsFinancialAid || claimsMicrosoft365 || claimsHRPayroll || claimsBank || claimsShipping || claimsRecruiter) && urgentMatch) {
    registerSignal({
      label: "Institution impersonation plus urgency",
      reason: "The message impersonates an institution or official role and uses urgency to force action.",
      category: "combo",
      points: 10,
      field: urgentMatch.field,
      text: urgentMatch.text,
      severity: "high"
    });
  }

  if (threatMatch && verifyAccountMatch) {
    registerSignal({
      label: "Account threat plus verification request",
      reason: "The email threatens account loss while also demanding account verification, a classic phishing pattern.",
      category: "combo",
      points: 10,
      field: threatMatch.field,
      text: threatMatch.text,
      severity: "high"
    });
  }

  for (const keyword of SUSPICIOUS_KEYWORDS) {
    const pattern = new RegExp(`\\b${escapeRegExp(keyword)}\\b`, "i");

    if (pattern.test(combinedText)) {
      suspiciousKeywords.add(keyword);
    }
  }

  const sortedSignals = [...signals].sort((left, right) => right.scoreImpact - left.scoreImpact);
  let score =
    categoryScores.senderRisk +
    categoryScores.linkRisk +
    categoryScores.languageRisk +
    categoryScores.requestRisk +
    categoryScores.channelRisk +
    comboBonus;

  const hasIdentityChannelThreatCombo =
    Boolean(identityInfoMatch || credentialMatch || sensitiveDataMatch) &&
    Boolean(unofficialChannelMatch || extractedPhoneNumbers.length > 0) &&
    Boolean(threatMatch);

  if (hasIdentityChannelThreatCombo && score < 45) {
    score = 45;
  }

  return {
    score: clamp(score, 0, 100),
    verdict: getVerdict(clamp(score, 0, 100)),
    categoryScores,
    comboBonus,
    senderDomain,
    senderDomainAssessment: summarizeSenderDomain(senderDomain, sortedSignals),
    suspiciousKeywords: Array.from(suspiciousKeywords),
    extractedLinks,
    extractedPhoneNumbers,
    suspiciousLinks,
    signals: sortedSignals,
    highlights: dedupeHighlights(highlights)
  };
}
