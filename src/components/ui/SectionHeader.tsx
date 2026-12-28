'use client';

import React, { memo } from 'react';

export interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  centered?: boolean;
  as?: 'h1' | 'h2';
  className?: string;
}

export const SectionHeader = memo(function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  centered = false,
  as = 'h1',
  className = '',
}: SectionHeaderProps) {
  const Heading = as;
  const titleClass = 'mt-1.5 type-section-heading text-[#231F20] break-words';

  if (centered) {
    return (
      <div className={`text-center max-w-2xl mx-auto ${className}`}>
        {eyebrow && (
          <p className="type-label uppercase tracking-wider text-[#8A756E]">{eyebrow}</p>
        )}
        <Heading className={titleClass}>{title}</Heading>
        {description && <p className="mt-2.5 text-[0.9375rem] text-[#6F6561] leading-[1.6]">{description}</p>}
        {action && <div className="mt-5 flex justify-center">{action}</div>}
      </div>
    );
  }

  return (
    <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="type-label uppercase tracking-wider text-[#8A756E]">{eyebrow}</p>
        )}
        <Heading className={titleClass}>{title}</Heading>
        {description && <p className="mt-2.5 text-[0.9375rem] text-[#6F6561] max-w-xl leading-[1.6]">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
});
