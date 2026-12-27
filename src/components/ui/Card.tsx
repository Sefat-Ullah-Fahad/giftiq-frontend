'use client';

import React, { memo } from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
  hoverable?: boolean;
  onClick?: () => void;
}

export const Card = memo(function Card({
  children,
  className = '',
  padded = false,
  hoverable = false,
  onClick,
}: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`min-w-0 bg-white border border-[#E7DDD5] rounded-2xl overflow-hidden ${
        padded ? 'p-4 sm:p-6' : ''
      } ${
        hoverable
          ? 'transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(35,31,32,0.16)]'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
});
