export type PrivacyCategory = 'email' | 'phone' | 'amount' | 'url' | 'ip' | 'custom';

export interface DetectedSensitiveItem {
  value: string;
  category: PrivacyCategory;
  count: number;
  selected: boolean;
}

const CATEGORY_PREFIX: Record<PrivacyCategory, string> = {
  email: 'EMAIL',
  phone: 'PHONE',
  amount: 'AMOUNT',
  url: 'URL',
  ip: 'IP',
  custom: 'NAME',
};

export const CATEGORY_LABELS: Record<PrivacyCategory, string> = {
  email: 'Email',
  phone: 'Phone',
  amount: 'Financial',
  url: 'URL',
  ip: 'IP address',
  custom: 'Custom',
};

const PATTERNS: Array<{ category: Exclude<PrivacyCategory, 'custom'>; regex: RegExp }> = [
  {
    category: 'email',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    category: 'url',
    regex: /https?:\/\/[^\s<>)"',;]+/g,
  },
  {
    category: 'amount',
    regex: /(?:[$€£₹¥]\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:[KMBTkmbt]|million|billion|thousand|lakh|crore))?|\b(?:USD|EUR|GBP|INR|CAD|AUD)\s?\d[\d,]*(?:\.\d{1,2})?\b)/g,
  },
  {
    category: 'ip',
    regex: /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g,
  },
  {
    category: 'phone',
    regex: /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\b\d{3}[\s.-])\d{3}[\s.-]\d{4}\b/g,
  },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function scanSensitive(text: string): DetectedSensitiveItem[] {
  const seen = new Map<string, DetectedSensitiveItem>();

  for (const { category, regex } of PATTERNS) {
    regex.lastIndex = 0;
    const matches = text.match(regex);
    if (!matches) continue;

    for (const raw of matches) {
      const value = raw.trim();
      if (value.length < 3) continue;
      const existing = seen.get(value);
      if (existing) {
        existing.count += 1;
      } else {
        seen.set(value, { value, category, count: 1, selected: true });
      }
    }
  }

  return Array.from(seen.values()).sort((a, b) => b.value.length - a.value.length);
}

export function maskText(
  text: string,
  items: Array<{ value: string; category: PrivacyCategory }>
): { maskedText: string; privacyMap: Record<string, string> } {
  const active = items
    .map((item) => ({ value: item.value.trim(), category: item.category }))
    .filter((item) => item.value.length > 0);

  if (active.length === 0) {
    return { maskedText: text, privacyMap: {} };
  }

  // Deduplicate by lowercase value and sort longest-first to avoid partial overwrites
  const uniqueMap = new Map<string, { value: string; category: PrivacyCategory }>();
  for (const item of active) {
    const key = item.value.toLowerCase();
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, item);
    }
  }
  const sorted = Array.from(uniqueMap.values()).sort((a, b) => b.value.length - a.value.length);

  const counters: Record<PrivacyCategory, number> = {
    email: 0,
    phone: 0,
    amount: 0,
    url: 0,
    ip: 0,
    custom: 0,
  };

  const privacyMap: Record<string, string> = {};
  let maskedText = text;

  for (const item of sorted) {
    counters[item.category] += 1;
    const token = `[[${CATEGORY_PREFIX[item.category]}_${counters[item.category]}]]`;
    const isWordBounded = /^[A-Za-z0-9]/.test(item.value) && /[A-Za-z0-9]$/.test(item.value);
    const pattern = isWordBounded
      ? new RegExp(`\\b${escapeRegExp(item.value)}\\b`, 'gi')
      : new RegExp(escapeRegExp(item.value), 'gi');

    if (pattern.test(maskedText)) {
      privacyMap[token] = item.value;
      maskedText = maskedText.replace(pattern, token);
    }
  }

  return { maskedText, privacyMap };
}

export function unmaskText(text: string, privacyMap?: Record<string, string>): string {
  if (!privacyMap || Object.keys(privacyMap).length === 0 || !text.includes('[[')) {
    return text;
  }

  let result = text;
  for (const [token, realValue] of Object.entries(privacyMap)) {
    const regex = new RegExp(escapeRegExp(token), 'gi');
    result = result.replace(regex, realValue);
  }
  return result;
}

export function unmaskValue<T>(value: T, privacyMap?: Record<string, string>): T {
  if (!privacyMap || Object.keys(privacyMap).length === 0 || value == null) {
    return value;
  }

  if (typeof value === 'string') {
    return unmaskText(value, privacyMap) as unknown as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => unmaskValue(item, privacyMap)) as unknown as T;
  }

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = unmaskValue(v, privacyMap);
    }
    return out as T;
  }

  return value;
}

export const PRIVACY_PROMPT_RULE = `\n\nPRIVACY TOKENS RULE:
Some confidential values in the BRD have been masked with placeholders such as [[EMAIL_1]], [[AMOUNT_1]], [[PHONE_1]], [[URL_1]], or [[NAME_1]]. Always copy those placeholders verbatim when referencing them. Never guess, alter, or invent the hidden values behind them.`;
