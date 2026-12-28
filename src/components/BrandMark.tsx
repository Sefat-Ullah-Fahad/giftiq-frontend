'use client';

import React, { memo } from 'react';

export interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  hideWordmarkOnMobile?: boolean;
  wordmarkClassName?: string;
  className?: string;
}

const LOGO_SRC = '/assets/aistudio/Gemini_Generated_Image__18_-Photoroom_cdb80805.png';

const SIZE_CLASSES: Record<NonNullable<BrandMarkProps['size']>, string> = {
  sm: 'w-8 h-8',
  md: 'w-9 h-9',
  lg: 'w-11 h-11 sm:w-12 sm:h-12',
};

export const BrandMark = memo(function BrandMark({
  size = 'md',
  showWordmark = true,
  hideWordmarkOnMobile = false,
  wordmarkClassName = 'text-base sm:text-[1.0625rem] lg:text-[1.1875rem]',
  className = '',
}: BrandMarkProps) {
  const wordmarkVisibility = hideWordmarkOnMobile ? 'hidden sm:inline-flex' : 'inline-flex';

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <span
        className={`relative ${SIZE_CLASSES[size]} overflow-hidden shrink-0 flex items-center justify-center bg-transparent`}
      >
        <img
          src={LOGO_SRC}
          alt="Giftiq logo"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain scale-[1.7] pointer-events-none select-none"
        />
      </span>
      {showWordmark && (
        <span className={`${wordmarkVisibility} items-center gap-2.5`}>
          <span
            aria-hidden="true"
            className="h-4 sm:h-5 w-px bg-[#D9C8BC] shrink-0"
          />
          <span
            className={`font-brand font-bold uppercase tracking-[0.22em] text-[#1E332E] whitespace-nowrap leading-none select-none ${wordmarkClassName}`}
          >
            GIFTIQ
          </span>
        </span>
      )}
    </span>
  );
});
