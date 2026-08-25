export type SameSite = 'Strict' | 'Lax' | 'None';

export interface CookieAttributes {
  domain?: string;
  path?: string;
  expires?: string;
  maxAge?: number;
  secure: boolean;
  httpOnly: boolean;
  sameSite?: SameSite;
  partitioned: boolean;
  priority?: string;
}

export interface CookieRecord {
  line: number;
  name: string;
  value: string;
  attributes: CookieAttributes;
  expiresAt?: Date;
  issues: string[];
}

const HEADER_PREFIX = /^set-cookie:\s*/i;

function normalizeSameSite(value: string): SameSite | undefined {
  const lower = value.toLowerCase();
  if (lower === 'strict') return 'Strict';
  if (lower === 'lax') return 'Lax';
  if (lower === 'none') return 'None';
  return undefined;
}

export function parseSetCookieLine(raw: string, line: number): CookieRecord {
  const issues: string[] = [];
  let text = raw.trim();
  if (HEADER_PREFIX.test(text)) {
    text = text.replace(HEADER_PREFIX, '');
  }
  const parts = text
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);
  const first = parts.shift() ?? '';
  const splitAt = first.indexOf('=');
  if (splitAt <= 0) {
    issues.push('missing name=value pair');
  }
  const name = splitAt > 0 ? first.slice(0, splitAt).trim() : '';
  const value = splitAt > 0 ? first.slice(splitAt + 1).trim() : first.trim();
  const attributes: CookieAttributes = {
    secure: false,
    httpOnly: false,
    partitioned: false,
  };
  for (const part of parts) {
    const at = part.indexOf('=');
    const key = (at === -1 ? part : part.slice(0, at)).trim().toLowerCase();
    const val = at === -1 ? '' : part.slice(at + 1).trim();
    switch (key) {
      case 'domain':
        attributes.domain = val;
        break;
      case 'path':
        attributes.path = val;
        break;
      case 'expires':
        attributes.expires = val;
        break;
      case 'max-age': {
        const seconds = Number(val);
        if (!Number.isInteger(seconds)) {
          issues.push(`invalid max-age: ${val}`);
        } else {
          attributes.maxAge = seconds;
        }
        break;
      }
      case 'secure':
        attributes.secure = true;
        break;
      case 'httponly':
        attributes.httpOnly = true;
        break;
      case 'partitioned':
        attributes.partitioned = true;
        break;
      case 'samesite': {
        const sameSite = normalizeSameSite(val);
        if (sameSite) {
          attributes.sameSite = sameSite;
        } else {
          issues.push(`invalid samesite: ${val}`);
        }
        break;
      }
      case 'priority':
        attributes.priority = val.toLowerCase();
        break;
      default:
        issues.push(`unknown attribute: ${key}`);
        break;
    }
  }
  let expiresAt: Date | undefined;
  if (attributes.maxAge !== undefined) {
    expiresAt = new Date(Date.now() + attributes.maxAge * 1000);
  } else if (attributes.expires) {
    const parsed = new Date(attributes.expires);
    if (Number.isNaN(parsed.getTime())) {
      issues.push(`invalid expires: ${attributes.expires}`);
    } else {
      expiresAt = parsed;
    }
  }
  return { line, name, value, attributes, expiresAt, issues };
}

export function parseHeaderText(text: string): CookieRecord[] {
  return text.split(/\r?\n/).flatMap((line, index) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return [];
    return [parseSetCookieLine(trimmed, index + 1)];
  });
}
