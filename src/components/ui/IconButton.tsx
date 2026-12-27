'use client';

import React, { memo } from 'react';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  tone?: 'default' | 'danger' | 'outline' | 'dark';
  size?: 'xs' | 'sm' | 'md';
}

const TONE_MAP = {
  default: 'text-[#6F6561] hover:text-[#231F20] hover:bg-[#F4EDE7]',
  danger: 'text-[#8A7E79] hover:text-[#9E3D47] hover:bg-[#FDF2F3]',
  outline: 'text-[#231F20] bg-white border border-[#E7DDD5] hover:border-[#B86B77]',
  dark: 'text-white bg-[#231F20] hover:bg-[#B86B77]',
};

const SIZE_MAP = {
  xs: 'p-1 rounded-md',
  sm: 'p-1.5 rounded-lg',
  md: 'p-2 rounded-lg',
};

export const IconButton = memo(function IconButton({
  label,
  tone = 'default',
  size = 'sm',
  type = 'button',
  className = '',
  children,
  ...rest
}: IconButtonProps) {
  const hasDisplayOverride = /(?:^|\s)(?:[a-z0-9]+:)?(?:hidden|block|inline-block|flex|inline-flex|grid)(?:\s|$)/.test(className);
  return (
    <button
      type={type}
      aria-label={label}
      className={`${
        hasDisplayOverride ? '' : 'inline-flex'
      } items-center justify-center shrink-0 transition-colors active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${TONE_MAP[tone]} ${SIZE_MAP[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
});
