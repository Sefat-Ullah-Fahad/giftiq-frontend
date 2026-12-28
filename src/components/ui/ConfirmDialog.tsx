'use client';

import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, HelpCircle, Trash2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export type ConfirmVariant = 'delete' | 'danger' | 'default';

export interface ConfirmOptions {
  /** Main explanation shown under the title. */
  message: string;
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
}

interface PendingConfirm extends ConfirmOptions {
  id: number;
  resolve: (ok: boolean) => void;
}

// A tiny module-level store, so any handler can `await confirmDialog(...)` without prop drilling.
let queue: PendingConfirm[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getCurrent(): PendingConfirm | null {
  return queue[0] ?? null;
}

/** Opens the site's confirmation dialog; resolves true when the user confirms. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    queue = [...queue, { ...options, id: nextId++, resolve }];
    emit();
  });
}

function settle(ok: boolean) {
  const current = queue[0];
  if (!current) return;
  queue = queue.slice(1);
  emit();
  current.resolve(ok);
}

const VARIANT_STYLE: Record<
  ConfirmVariant,
  { icon: React.ComponentType<{ className?: string }>; iconWrap: string; button: string }
> = {
  delete: {
    icon: Trash2,
    iconWrap: 'bg-[#FDECEE] text-[#B3394A]',
    button: 'bg-[#B3394A] hover:bg-[#9A2F3F] focus-visible:ring-[#B3394A]/40',
  },
  danger: {
    icon: AlertTriangle,
    iconWrap: 'bg-[#FDF3E6] text-[#B26A12]',
    button: 'bg-[#B3394A] hover:bg-[#9A2F3F] focus-visible:ring-[#B3394A]/40',
  },
  default: {
    icon: HelpCircle,
    iconWrap: 'bg-[#F7ECEE] text-[#B86B77]',
    button: 'bg-[#231F20] hover:bg-[#3A3335] focus-visible:ring-[#231F20]/30',
  },
};

/** Renders the confirmation dialog. Mount once in the app shell. */
export function ConfirmHost() {
  const current = useSyncExternalStore(subscribe, getCurrent, () => null);
  const { tr } = useLanguage();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!current) return;
    // Focus "Cancel" first, so an accidental Enter never deletes anything.
    const t = window.setTimeout(() => cancelRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        settle(false);
      }
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [current]);

  const variant = current?.variant ?? 'default';
  const style = VARIANT_STYLE[variant];
  const Icon = style.icon;

  const defaults: Record<ConfirmVariant, { title: string; confirm: string }> = {
    delete: { title: tr('Delete permanently?', 'স্থায়ীভাবে মুছে ফেলবেন?'), confirm: tr('Delete', 'মুছে ফেলুন') },
    danger: { title: tr('Are you sure?', 'আপনি কি নিশ্চিত?'), confirm: tr('Yes, continue', 'হ্যাঁ, চালিয়ে যান') },
    default: { title: tr('Please confirm', 'নিশ্চিত করুন'), confirm: tr('Confirm', 'নিশ্চিত করুন') },
  };

  return (
    <AnimatePresence>
      {current && (
        <motion.div
          key={current.id}
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="absolute inset-0 bg-[#161112]/45 backdrop-blur-[2px]" onClick={() => settle(false)} aria-hidden="true" />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`confirm-title-${current.id}`}
            aria-describedby={`confirm-msg-${current.id}`}
            className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl shadow-black/20 border border-[#E7DDD5] p-5 sm:p-6"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          >
            <div className="flex items-start gap-4">
              <span className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center ${style.iconWrap}`}>
                <Icon className="w-5 h-5" />
              </span>
              <div className="min-w-0 pt-0.5">
                <h2 id={`confirm-title-${current.id}`} className="text-base sm:text-lg font-semibold text-[#231F20]">
                  {current.title || defaults[variant].title}
                </h2>
                <p id={`confirm-msg-${current.id}`} className="mt-1.5 text-sm text-[#6F6561] leading-relaxed break-words">
                  {current.message}
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => settle(false)}
                className="px-4 py-2.5 text-sm font-medium text-[#231F20] bg-white border border-[#D8CBBF] hover:bg-[#FAF5F1] rounded-xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B86B77]/40"
              >
                {current.cancelLabel || tr('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={() => settle(true)}
                className={`px-4 py-2.5 text-sm font-semibold text-white rounded-xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 ${style.button}`}
              >
                {current.confirmLabel || defaults[variant].confirm}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
