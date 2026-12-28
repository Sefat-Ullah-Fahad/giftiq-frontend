'use client';

import React, { memo } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface QuantityStepperProps {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  disableDecrement?: boolean;
  disableIncrement?: boolean;
  tone?: 'neutral' | 'rose';
  size?: 'xs' | 'sm' | 'md';
  label?: string;
}

export const QuantityStepper = memo(function QuantityStepper({
  value,
  onDecrement,
  onIncrement,
  disableDecrement = false,
  disableIncrement = false,
  tone = 'neutral',
  size = 'sm',
  label,
}: QuantityStepperProps) {
  const { tr, num } = useLanguage();
  const name = label || tr('quantity', 'পরিমাণ');
  const wrapperClass =
    tone === 'rose'
      ? 'border-[#B86B77] bg-[#F7ECEE]'
      : 'border-[#E7DDD5] bg-[#FAF6F2]';

  const padClass =
    size === 'xs' ? 'p-1' : size === 'md' ? 'p-2.5' : 'p-1.5 sm:px-2 sm:py-1.5';
  const iconClass = size === 'xs' ? 'w-2.5 h-2.5' : size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const numClass = size === 'xs' ? 'px-1.5 text-[0.6875rem]' : size === 'md' ? 'px-4 text-sm' : 'px-2 text-xs';

  return (
    <div className={`inline-flex items-center border rounded-lg shrink-0 ${wrapperClass}`}>
      <button
        type="button"
        onClick={onDecrement}
        disabled={disableDecrement}
        aria-label={tr(`Decrease ${name}`, `${name} কমান`)}
        className={`${padClass} text-[#231F20] hover:text-[#B86B77] disabled:opacity-40 active:scale-95 transition-colors cursor-pointer`}
      >
        <Minus className={iconClass} />
      </button>
      <span className={`${numClass} font-semibold tabular-nums text-[#231F20]`}>{num(value)}</span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={disableIncrement}
        aria-label={tr(`Increase ${name}`, `${name} বাড়ান`)}
        className={`${padClass} text-[#231F20] hover:text-[#B86B77] disabled:opacity-40 active:scale-95 transition-colors cursor-pointer`}
      >
        <Plus className={iconClass} />
      </button>
    </div>
  );
});
