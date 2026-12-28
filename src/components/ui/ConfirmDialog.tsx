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
  { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; iconWrap: string; button: string }
> = {
  delete: {
    icon: Trash2,
    iconWrap: 'bg-[#FDECEE] text-[#B3394A] ring-[#F4C7CE]',
    button: 'bg-[#B3394A] hover:bg-[#9A2F3F] focus-visible:ring-[#B3394A]/40',
  },
  danger: {
    icon: AlertTriangle,
    iconWrap: 'bg-[#FDF3E6] text-[#C27C1A] ring-[#F5D9AE]',
    button: 'bg-[#B3394A] hover:bg-[#9A2F3F] focus-visible:ring-[#B3394A]/40',
  },
  default: {
    icon: HelpCircle,
    iconWrap: 'bg-[#F7ECEE] text-[#B86B77] ring-[#EBC7CC]',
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
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="absolute inset-0 bg-[#161112]/50 backdrop-blur-[3px]" onClick={() => settle(false)} aria-hidden="true" />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`confirm-title-${current.id}`}
            aria-describedby={`confirm-msg-${current.id}`}
            className="relative w-full max-w-[25rem] rounded-3xl bg-white shadow-2xl shadow-black/25 px-6 pt-8 pb-6 sm:px-8 text-center"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 380, damping: 22 }}
          >
            {/* Large outlined icon that pops in, in the style of a SweetAlert dialog */}
            <motion.span
              className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center ring-4 ${style.iconWrap}`}
              initial={{ scale: 0.4, rotate: -12 }}
              animate={{ scale: [0.4, 1.12, 1], rotate: [-12, 6, 0] }}
              transition={{ duration: 0.5, delay: 0.05, ease: "easeOut" }}
            >
              <motion.span
                animate={variant === "default" ? undefined : { rotate: [0, -10, 10, -6, 6, 0] }}
                transition={{ duration: 0.6, delay: 0.45 }}
                className="inline-flex"
              >
                <Icon className="w-9 h-9" strokeWidth={1.8} />
              </motion.span>
            </motion.span>

            <h2 id={`confirm-title-${current.id}`} className="mt-5 text-xl sm:text-[1.375rem] font-semibold text-[#231F20] leading-snug">
              {current.title || defaults[variant].title}
            </h2>
            <p id={`confirm-msg-${current.id}`} className="mt-2 text-sm sm:text-[0.9375rem] text-[#6F6561] leading-relaxed break-words">
              {current.message}
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => settle(false)}
                className="px-4 py-3 text-sm font-semibold text-[#4A423F] bg-[#F3EEEA] hover:bg-[#E9E1DB] rounded-xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B86B77]/40"
              >
                {current.cancelLabel || tr("Cancel", "বাতিল")}
              </button>
              <button
                type="button"
                onClick={() => settle(true)}
                className={`px-4 py-3 text-sm font-semibold text-white rounded-xl shadow-md transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 ${style.button}`}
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
