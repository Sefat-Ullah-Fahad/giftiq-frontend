'use client';

import React, { memo } from 'react';
import { X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

export const ToastStack = memo(function ToastStack() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-4 lg:bottom-6 z-50 flex flex-col gap-2 sm:max-w-xs sm:w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-xs font-medium shadow-lg border ${
            t.tone === 'error'
              ? 'bg-[#FDF2F3] border-[#EBC7CC] text-[#9E3D47]'
              : t.tone === 'success'
              ? 'bg-[#231F20] border-[#231F20] text-white'
              : 'bg-white border-[#E7DDD5] text-[#231F20]'
          }`}
        >
          <span className="min-w-0 break-words">{t.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
});
