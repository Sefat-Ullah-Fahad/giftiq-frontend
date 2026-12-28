'use client';

import React, { memo } from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface LanguageToggleProps {
  compact?: boolean;
  fullWidth?: boolean;
  className?: string;
}

export const LanguageToggle = memo(function LanguageToggle({
  compact = false,
  fullWidth = false,
  className = '',
}: LanguageToggleProps) {
  const { lang, setLang } = useLanguage();

  const hasDisplayOverride = /(?:^|\s)(?:[a-z0-9]+:)?(?:hidden|block|inline-block|flex|inline-flex|grid)(?:\s|$)/.test(className);
  const displayClass = hasDisplayOverride ? '' : 'inline-flex';

  if (compact) {
    return (
      <div
        role="group"
        aria-label="Language switcher"
        className={`${displayClass} items-center p-0.5 rounded-lg bg-[#F4EDE7] border border-[#E7DDD5] shrink-0 ${
          fullWidth ? 'w-full' : ''
        } ${className}`}
      >
        <button
          type="button"
          onClick={() => setLang('en')}
          aria-pressed={lang === 'en'}
          className={`px-1.5 sm:px-2 py-1 rounded-md text-[0.625rem] sm:text-[0.6875rem] font-semibold leading-none transition-colors cursor-pointer whitespace-nowrap ${
            fullWidth ? 'flex-1 py-2 text-xs' : ''
          } ${
            lang === 'en'
              ? 'bg-[#231F20] text-white shadow-2xs'
              : 'text-[#5A514D] hover:text-[#231F20]'
          }`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLang('bn')}
          aria-pressed={lang === 'bn'}
          className={`px-1.5 sm:px-2 py-1 rounded-md text-[0.625rem] sm:text-[0.6875rem] font-semibold leading-none transition-colors cursor-pointer whitespace-nowrap ${
            fullWidth ? 'flex-1 py-2 text-xs' : ''
          } ${
            lang === 'bn'
              ? 'bg-[#B86B77] text-white shadow-2xs'
              : 'text-[#5A514D] hover:text-[#231F20]'
          }`}
        >
          বাংলা
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`${displayClass} items-center gap-0.5 p-0.5 rounded-xl bg-[#F4EDE7] border border-[#E7DDD5] shrink-0 ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      <Globe className="w-3.5 h-3.5 text-[#8A756E] ml-1.5 mr-0.5 shrink-0 hidden sm:block" />
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-2.5 py-1.5 rounded-lg text-[0.6875rem] font-semibold leading-none transition-colors cursor-pointer whitespace-nowrap ${
          fullWidth ? 'flex-1 py-2.5 text-xs' : ''
        } ${
          lang === 'en'
            ? 'bg-[#231F20] text-white shadow-2xs'
            : 'text-[#5A514D] hover:text-[#231F20]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('bn')}
        aria-pressed={lang === 'bn'}
        className={`px-2.5 py-1.5 rounded-lg text-[0.6875rem] font-semibold leading-none transition-colors cursor-pointer whitespace-nowrap ${
          fullWidth ? 'flex-1 py-2.5 text-xs' : ''
        } ${
          lang === 'bn'
            ? 'bg-[#B86B77] text-white shadow-2xs'
            : 'text-[#5A514D] hover:text-[#231F20]'
        }`}
      >
        বাংলা
      </button>
    </div>
  );
});
