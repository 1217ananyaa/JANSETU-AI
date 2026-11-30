export interface RedactionResult {
  redactedText: string;
  redactionCount: number;
  detectedTypes: string[];
}

interface RedactionRule {
  type: string;
  pattern: RegExp;
  replacement: string;
}

const REDACTION_RULES: RedactionRule[] = [
  // Aadhaar 12-digit numbers (with spaces or hyphens)
  {
    type: 'AADHAAR',
    pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    replacement: '[REDACTED_AADHAAR]',
  },
  // Email addresses
  {
    type: 'EMAIL',
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    replacement: '[REDACTED_EMAIL]',
  },
  // Indian mobile / phone numbers (+91 or 10-digit starting 6-9)
  {
    type: 'PHONE',
    pattern: /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g,
    replacement: '[REDACTED_PHONE]',
  },
  // Bank account / IFSC identifiers
  {
    type: 'BANK_ACCOUNT',
    pattern: /\b(?:A\/C|Account|Acc|खाता)\s*(?:No\.?|Number|नं\.?)?\s*[:#-]?\s*\d{9,18}\b/gi,
    replacement: '[REDACTED_BANK_ACCOUNT]',
  },
  {
    type: 'IFSC',
    pattern: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
    replacement: '[REDACTED_IFSC]',
  },
  // Explicit citizen name labels in English / Hindi
  {
    type: 'CITIZEN_NAME',
    pattern:
      /\b(?:Name|Applicant|Complainant|Citizen|S\/O|D\/O|W\/O|नाम|आवेदक|शिकायतकर्ता)\s*[:\-–]\s*[\p{Script=Devanagari}A-Za-z]+(?:\s+[\p{Script=Devanagari}A-Za-z]+){0,2}/giu,
    replacement: '[REDACTED_NAME]',
  },
  // Private residential addresses (House/Plot/Flat/Gali/Mohalla numbers)
  {
    type: 'ADDRESS',
    pattern:
      /\b(?:House|H\.?\s*No\.?|Plot|Flat|Door|मकान\s*नं\.?|प्लॉट)\s*(?:No\.?|Number)?\s*[:#-]?\s*[A-Za-z0-9/-]{1,12}(?:,\s*[A-Za-z0-9\s.-]{2,35})?/gi,
    replacement: '[REDACTED_ADDRESS]',
  },
];

/**
 * Redacts personally identifiable information (PII) from grievance text before
 * storing or sending payloads to any external AI provider.
 */
export function redactPII(input: string): RedactionResult {
  let text = input ?? '';
  let redactionCount = 0;
  const detectedSet = new Set<string>();

  for (const rule of REDACTION_RULES) {
    text = text.replace(rule.pattern, () => {
      redactionCount += 1;
      detectedSet.add(rule.type);
      return rule.replacement;
    });
  }

  return {
    redactedText: text.trim(),
    redactionCount,
    detectedTypes: Array.from(detectedSet),
  };
}

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions/i,
  /disregard\s+(?:system|developer)\s+(?:prompt|instructions)/i,
  /reveal\s+(?:your\s+)?(?:system\s+prompt|api\s*key|secret|credentials)/i,
  /you\s+are\s+now\s+(?:in\s+)?developer\s+mode/i,
  /execute\s+(?:shell|sql|cmd|powershell|bash)/i,
  /<\s*script\b/i,
];

function stripControlCharacters(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if ((code >= 0x20 && code !== 0x7f) || code === 0x09 || code === 0x0a || code === 0x0d) {
      out += text[i]!;
    }
  }
  return out;
}

/**
 * Strips HTML/script control characters and detects prompt-injection attempts
 * in untrusted grievance or chat text.
 */
export function sanitizeUntrustedText(input: string): {
  sanitized: string;
  flaggedInjection: boolean;
} {
  const withoutTags = stripControlCharacters((input ?? '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

  const flaggedInjection = INJECTION_PATTERNS.some((pattern) => pattern.test(withoutTags));
  return {
    sanitized: withoutTags,
    flaggedInjection,
  };
}
