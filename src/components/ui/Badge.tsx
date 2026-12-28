'use client';

import React, { memo } from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  tone?: 'neutral' | 'rose' | 'dark' | 'success' | 'danger' | 'amber';
  className?: string;
}

const TONE_MAP = {
  neutral: 'bg-[#F4EDE7] text-[#5A514D] border-[#E7DDD5]',
  rose: 'bg-[#F7ECEE] text-[#9F5561] border-[#E8CCD1]',
  dark: 'bg-[#231F20] text-white border-[#231F20]',
  success: 'bg-[#F0F7F2] text-[#234E2E] border-[#C3DEC9]',
  danger: 'bg-[#FDF2F3] text-[#9E3D47] border-[#EBC7CC]',
  amber: 'bg-[#FDF6E9] text-[#9A6324] border-[#EBD6AE]',
};

export const Badge = memo(function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[0.625rem] sm:text-[0.6875rem] font-semibold whitespace-nowrap ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
});
