// Bangladeshi mobile numbers: exactly 11 digits, starting with 01 (e.g. 01712345678).

export const BD_MOBILE_LENGTH = 11;

/** Keeps only digits, turns a +880 / 880 prefix into 0 and caps the length at 11. */
export function toBdMobileInput(value: string): string {
  let digits = (value || '').replace(/\D/g, '');
  if (digits.startsWith('880')) digits = `0${digits.slice(3)}`;
  return digits.slice(0, BD_MOBILE_LENGTH);
}

export function isValidBdMobile(value: string): boolean {
  return /^01\d{9}$/.test((value || '').trim());
}
