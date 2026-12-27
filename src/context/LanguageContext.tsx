'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CATEGORY_BN,
  formatNumberForLang,
  formatPriceForLang,
  STATUS_BN,
  STEP_LABELS_BN,
  type Language,
} from '@/lib/i18n';

const STORAGE_KEY = 'giftiq_lang_v1';

interface LanguageContextValue {
  lang: Language;
  isBn: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  tr: (en: string, bn: string) => string;
  num: (value: string | number) => string;
  price: (amount: number) => string;
  statusLabel: (status: string) => string;
  stepLabel: (num: number, fallbackLabel: string) => string;
  stepShort: (num: number, fallbackShort: string) => string;
  categoryName: (slug: string, fallback: string) => string;
  categoryShort: (slug: string, fallback: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Always start in English for SSR & first load as requested
  const [lang, setLangState] = useState<Language>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'bn' || saved === 'en') {
        setLangState(saved);
      }
    } catch {
      // ignore storage access issues
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage access issues
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Language = prev === 'en' ? 'bn' : 'en';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore storage access issues
      }
      return next;
    });
  }, []);

  const value = useMemo<LanguageContextValue>(() => {
    const isBn = lang === 'bn';
    return {
      lang,
      isBn,
      setLang,
      toggleLang,
      tr: (en, bn) => (isBn ? bn : en),
      num: (v) => formatNumberForLang(v, lang),
      price: (amt) => formatPriceForLang(amt, lang),
      statusLabel: (status) => (isBn ? STATUS_BN[status] || status : status),
      stepLabel: (n, fallback) => (isBn ? STEP_LABELS_BN[n]?.label || fallback : fallback),
      stepShort: (n, fallback) => (isBn ? STEP_LABELS_BN[n]?.short || fallback : fallback),
      categoryName: (slug, fallback) => (isBn ? CATEGORY_BN[slug]?.name || fallback : fallback),
      categoryShort: (slug, fallback) => (isBn ? CATEGORY_BN[slug]?.short || fallback : fallback),
    };
  }, [lang, setLang, toggleLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
