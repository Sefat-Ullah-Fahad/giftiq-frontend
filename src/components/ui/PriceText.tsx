'use client';

import React, { memo } from 'react';
import { useLanguage } from '@/context/LanguageContext';

export interface PriceTextProps {
  amount: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  strikethrough?: boolean;
  freeLabel?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: 'text-xs',
  sm: 'text-sm',
  md: 'text-base sm:text-lg',
  lg: 'text-lg sm:text-[1.1875rem]',
  xl: 'text-lg sm:text-xl',
  '2xl': 'text-xl sm:text-2xl',
};

export const PriceText = memo(function PriceText({
  amount,
  size = 'md',
  strikethrough = false,
  freeLabel,
  className = '',
}: PriceTextProps) {
  const { price, tr } = useLanguage();

  if (!strikethrough && freeLabel && amount === 0) {
    const label = freeLabel.toLowerCase() === 'free' ? tr('Free', 'ফ্রি') : freeLabel;
    return (
      <span className={`font-semibold whitespace-nowrap shrink-0 text-[#5A514D] ${SIZE_MAP[size]} ${className}`}>
        {label}
      </span>
    );
  }
  return (
    <span
      className={`tabular-nums whitespace-nowrap shrink-0 ${
        strikethrough ? 'line-through text-[#8A7E79] font-normal' : 'font-semibold text-[#231F20]'
      } ${SIZE_MAP[size]} ${className}`}
    >
      {price(amount)}
    </span>
  );
});
