'use client';

import React, { memo, useState } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { ANNOUNCEMENT_BN } from '@/lib/i18n';

export const AnnouncementBar = memo(function AnnouncementBar({
  text,
  show,
}: {
  text?: string;
  show?: boolean;
}) {
  const { isBn, tr } = useLanguage();
  const [dismissed, setDismissed] = useState(false);
  if (!show || !text || dismissed) return null;

  const displayText =
    isBn && text.toLowerCase().includes('complimentary delivery')
      ? ANNOUNCEMENT_BN
      : text;

  return (
    <div className="min-h-9 bg-[#231F20] text-[#F9F3EE] flex items-center justify-between gap-2 px-3 sm:px-6 py-1.5 text-xs sm:text-[0.8125rem] font-medium">
      <span className="truncate min-w-0 mx-auto text-center">{displayText}</span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={tr('Dismiss announcement', 'ঘোষণা বন্ধ করুন')}
        className="p-1 text-[#C8BEB8] hover:text-white transition-colors shrink-0 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
});
