'use client';

import React, { memo } from 'react';
import { PageLoader } from './PageLoader';

export const EmptyState = memo(function EmptyState({
  icon,
  title,
  description,
  actions,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-20 text-center">
      {icon && <div className="flex justify-center mb-4 text-[#B5A8A2]">{icon}</div>}
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#231F20]">{title}</h1>
      {description && <p className="mt-2 text-sm text-[#6F6561]">{description}</p>}
      {actions && <div className="mt-7 flex flex-wrap items-center justify-center gap-3">{actions}</div>}
    </div>
  );
});

export const LoadingSpinner = PageLoader;
