'use client';

import React, { memo } from 'react';
import { Check, Scale } from 'lucide-react';
import type { GiftBoxItem } from '@/types';
import { formatDimsCm, getBoxPhysicalSpecs } from '@/lib/capacityEngine';
import { BoxVisual } from '@/components/VisualAsset';
import { Button, PriceText } from '@/components/ui';

export const BoxOptionCard = memo(function BoxOptionCard({
  box,
  selected,
  tooSmall,
  tooSmallReason,
  onSelect,
}: {
  box: GiftBoxItem;
  selected: boolean;
  tooSmall: boolean;
  tooSmallReason?: string;
  onSelect: (box: GiftBoxItem, tooSmall: boolean) => void;
}) {
  const specs = getBoxPhysicalSpecs(box);

  return (
    <article
      onClick={() => onSelect(box, tooSmall)}
      className={`group min-w-0 flex flex-col bg-white rounded-xl border p-2 sm:p-3 transition-all active:scale-[0.98] ${
        tooSmall
          ? 'opacity-70 border-[#E7DDD5] cursor-pointer'
          : selected
          ? 'border-[#B86B77] ring-2 ring-[#B86B77]/20 shadow-sm cursor-pointer'
          : 'border-[#E7DDD5] hover:border-[#C9B3A9] cursor-pointer'
      }`}
    >
      <BoxVisual box={box} className="w-full h-28 sm:h-36" />
      <div className="pt-2.5 sm:pt-3 flex flex-col flex-1 min-w-0">
        <p className="text-[10px] sm:text-[11px] font-mono text-[#6F6561] truncate">
          {formatDimsCm(specs.internalDimensions)}
        </p>
        <h3 className="mt-0.5 sm:mt-1 text-[13px] sm:text-[15px] font-semibold text-[#231F20] leading-snug break-words">
          {box.name}
        </h3>
        <p className="mt-0.5 text-[11px] sm:text-xs text-[#6F6561] line-clamp-2 flex-1">
          {box.capacityLabel}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] text-[#7D726E] tabular-nums">
          <span>Up to {specs.maxCapacityUnits} units</span>
          <span className="inline-flex items-center gap-0.5">
            <Scale className="w-2.5 h-2.5" />
            {specs.maxWeightKg} kg
          </span>
        </div>
        {tooSmall && (
          <p className="mt-1 text-[10px] sm:text-[11px] font-medium text-[#A63D49]">
            {tooSmallReason || 'Some packed items need review for this box'}
          </p>
        )}
        <div className="mt-2 sm:mt-2.5 pt-2 sm:pt-2.5 border-t border-[#F0E8E1] flex flex-wrap items-center justify-between gap-1.5">
          <PriceText amount={box.basePrice} size="md" />
          <Button
            variant={selected ? 'primary' : 'soft'}
            size="xs"
            leftIcon={selected ? <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : undefined}
            className="px-2 min-[380px]:px-2.5 sm:px-3"
          >
            {selected ? 'Picked' : 'Select'}
          </Button>
        </div>
      </div>
    </article>
  );
});
