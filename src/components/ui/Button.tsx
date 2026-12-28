'use client';

import React, { memo } from 'react';
import { useLanguage } from '@/context/LanguageContext';

export type ButtonVariant = 'primary' | 'dark' | 'outline' | 'soft' | 'ghost' | 'danger' | 'glass';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#B86B77] hover:bg-[#9F5561] text-white shadow-xs',
  dark: 'bg-[#231F20] hover:bg-[#B86B77] text-white',
  outline: 'bg-white border border-[#E7DDD5] hover:border-[#B86B77] text-[#231F20]',
  soft: 'bg-[#F4EDE7] border border-[#E7DDD5] hover:bg-[#EAE0D6] text-[#231F20]',
  ghost: 'bg-transparent hover:bg-[#F4EDE7] text-[#5A514D] hover:text-[#231F20]',
  danger: 'bg-[#FDF2F3] border border-[#EBC7CC] hover:bg-[#F9DDE1] text-[#9E3D47]',
  glass: 'bg-white/15 hover:bg-white/25 border border-white/40 backdrop-blur-sm text-white',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'px-2.5 py-1.5 text-xs leading-[1.4] rounded-lg gap-1',
  sm: 'px-3 py-2 text-[0.8125rem] sm:text-sm leading-[1.4] rounded-lg gap-1.5',
  md: 'px-4 sm:px-5 py-2.5 text-sm leading-[1.4] rounded-xl gap-2',
  lg: 'px-5 sm:px-6 py-3 sm:py-3.5 text-[0.9375rem] leading-[1.4] rounded-xl gap-2',
};

export const Button = memo(function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const { tr } = useLanguage();
  const hasDisplayOverride = /(?:^|\s)(?:[a-z0-9]+:)?(?:hidden|block|inline-block|flex|inline-flex|grid)(?:\s|$)/.test(className);
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${
        hasDisplayOverride ? '' : 'inline-flex'
      } items-center justify-center font-semibold whitespace-nowrap transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {leftIcon ? <span className="shrink-0 inline-flex items-center">{leftIcon}</span> : null}
      <span>{loading ? tr('Please wait…', 'একটু অপেক্ষা করুন…') : children}</span>
      {rightIcon && !loading ? <span className="shrink-0 inline-flex items-center">{rightIcon}</span> : null}
    </button>
  );
});
