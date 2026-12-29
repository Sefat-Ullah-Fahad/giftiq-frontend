'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { getBusyCount, subscribeBusy } from '@/lib/busy';
import { installBusyTargets } from '@/lib/busyTarget';

/** Quick saves never show it; only work still running after this long does. */
const SHOW_AFTER_MS = 400;

export function BusyIndicator({ tone = 'store' }: { tone?: 'store' | 'admin' }) {
  const { tr } = useLanguage();
  const busy = useSyncExternalStore(subscribeBusy, getBusyCount, () => 0) > 0;
  const [visible, setVisible] = useState(false);

  // Admin: also spin the very button or field that started the save/edit/delete.
  useEffect(() => (tone === 'admin' ? installBusyTargets() : undefined), [tone]);

  useEffect(() => {
    if (!busy) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [busy]);

  if (!visible) return null;

  const colors =
    tone === 'admin'
      ? 'bg-[#0F172A] text-white'
      : 'bg-[#231F20] text-white';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 z-[90] flex justify-center px-4 ${
        tone === 'admin' ? 'bottom-6' : 'bottom-[5.25rem] md:bottom-6'
      }`}
    >
      <div
        className={`busy-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium shadow-lg ${colors}`}
      >
        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
        <span>{tr('Please wait…', 'একটু অপেক্ষা করুন…')}</span>
      </div>
    </div>
  );
}
