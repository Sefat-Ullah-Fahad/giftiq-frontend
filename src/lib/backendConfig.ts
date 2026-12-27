'use client';

export function getApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim() || '';
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return raw.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export const isRemoteApiConfigured: boolean = Boolean(getApiBaseUrl());

export function normalizePhoneForAuth(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('880') && digits.length >= 13) return `0${digits.slice(3)}`;
  return digits;
}

export function phoneToSyntheticEmail(phone: string): string {
  return `${normalizePhoneForAuth(phone)}@phone.giftiq.app`;
}
