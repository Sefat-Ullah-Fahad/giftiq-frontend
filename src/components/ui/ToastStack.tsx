'use client';

import React, { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useStore, type ToastItem } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';

const TONES: Record<
  ToastItem['tone'],
  { icon: React.ComponentType<{ className?: string }>; iconWrap: string; bar: string; ring: string }
> = {
  success: {
    icon: CheckCircle2,
    iconWrap: 'bg-[#E8F4EC] text-[#2F7A48]',
    bar: 'bg-[#2F7A48]',
    ring: 'border-[#CFE6D7]',
  },
  error: {
    icon: AlertCircle,
    iconWrap: 'bg-[#FDECEE] text-[#B3394A]',
    bar: 'bg-[#B3394A]',
    ring: 'border-[#F1CDD2]',
  },
  default: {
    icon: Info,
    iconWrap: 'bg-[#F7ECEE] text-[#B86B77]',
    bar: 'bg-[#B86B77]',
    ring: 'border-[#E7DDD5]',
  },
};

/**
 * Site-wide notifications: top-centre on phones (clear of the bottom nav and builder bar),
 * top-right under the header on larger screens. Each toast has an icon, an optional title,
 * the message, a close button and a bar that shows how long it will stay.
 */
export const ToastStack = memo(function ToastStack() {
  const { toasts, dismissToast } = useStore();
  const { tr } = useLanguage();

  return (
    <div
      aria-live="polite"
      aria-relevant="additions"
      className="fixed z-[90] top-3 left-3 right-3 sm:left-auto sm:right-5 sm:top-20 sm:w-[23rem] flex flex-col gap-2.5 pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const tone = TONES[t.tone] ?? TONES.default;
          const Icon = tone.icon;
          return (
            <motion.div
              key={t.id}
              layout
              role={t.tone === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, transition: { duration: 0.18 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className={`pointer-events-auto relative overflow-hidden rounded-2xl bg-white border ${tone.ring} shadow-[0_18px_40px_-16px_rgba(35,31,32,0.35)]`}
            >
              <div className="flex items-start gap-3 p-3.5 pr-2.5">
                <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center ${tone.iconWrap}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  {t.title && (
                    <p className="text-sm font-semibold text-[#231F20] leading-snug">{t.title}</p>
                  )}
                  <p
                    className={`break-words leading-snug ${
                      t.title ? 'mt-0.5 text-[0.8125rem] text-[#5A514D]' : 'text-sm font-medium text-[#231F20]'
                    }`}
                  >
                    {t.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  aria-label={tr('Dismiss notification', 'নোটিফিকেশন বন্ধ করুন')}
                  className="w-8 h-8 shrink-0 -mt-0.5 rounded-lg flex items-center justify-center text-[#8A7E79] hover:text-[#231F20] hover:bg-[#F4EDE7] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <motion.span
                aria-hidden="true"
                className={`absolute left-0 bottom-0 h-[3px] ${tone.bar} opacity-70`}
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: t.duration / 1000, ease: 'linear' }}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
});
