/**
 * Centralized URL and URI sanitizers for safe rendering in href, src, and CSS url().
 */
export function sanitizeImageUrl(raw?: string | null): string {
  const value = (raw ?? '').trim();
  if (!value || value.length > 2048) return '';
  if (value.startsWith('/')) {
    return !value.startsWith('//') && !/[\\\r\n"']/.test(value) ? value : '';
  }
  try {
    const parsed = new URL(value);
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !parsed.username &&
      !parsed.password &&
      !/[\\\r\n"']/.test(value)
    ) {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidImageUrl(raw?: string | null): boolean {
  return Boolean(sanitizeImageUrl(raw));
}

export function sanitizeCssUrl(raw?: string | null): string | null {
  const clean = sanitizeImageUrl(raw);
  if (!clean) return null;
  const escaped = clean.replace(/[\\()"'\r\n]/g, (ch) => `\\${ch}`);
  return `url("${escaped}")`;
}

export function sanitizeTelHref(phone?: string | null): string {
  const clean = (phone ?? '').replace(/[^\d+\-() ]/g, '').trim();
  return clean ? `tel:${clean.replace(/\s+/g, '')}` : '#';
}
