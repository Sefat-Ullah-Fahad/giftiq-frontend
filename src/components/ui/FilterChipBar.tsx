'use client';

import React, { memo } from 'react';
import { HorizontalScrollRow } from './HorizontalScrollRow';

export interface FilterChipBarProps<T extends string> {
  items: Array<{ key: T; label: string }>;
  activeKey: T;
  onSelect: (key: T) => void;
  className?: string;
}

function FilterChipBarInner<T extends string>({
  items,
  activeKey,
  onSelect,
  className = '',
}: FilterChipBarProps<T>) {
  return (
    <HorizontalScrollRow
      activeKey={activeKey}
      wrapOnSm
      className={className}
      ariaLabel="Filter options"
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            data-active={active ? 'true' : 'false'}
            aria-pressed={active}
            onClick={() => onSelect(item.key)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active
                ? 'bg-[#231F20] text-white'
                : 'bg-white border border-[#E7DDD5] text-[#5A514D] hover:border-[#B86B77]'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </HorizontalScrollRow>
  );
}

export const FilterChipBar = memo(FilterChipBarInner) as typeof FilterChipBarInner;
