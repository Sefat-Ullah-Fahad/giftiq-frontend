'use client';

import React, { memo } from 'react';
import { AlertCircle, Check, Package, Scale } from 'lucide-react';
import type { GiftBoxItem } from '@/types';
import { formatDimsCm, getBoxPhysicalSpecs } from '@/lib/capacityEngine';
import { useLanguage } from '@/context/LanguageContext';
import { BoxVisual } from '@/components/VisualAsset';
import { PriceText } from '@/components/ui';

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
  const { tr, num } = useLanguage();
  const specs = getBoxPhysicalSpecs(box);

  return (
    <button
      type="button"
      onClick={() => onSelect(box, tooSmall)}
      aria-pressed={selected}
      className={`group relative min-w-0 flex flex-col text-left bg-white rounded-2xl border p-2 sm:p-2.5 transition-all duration-200 active:scale-[0.98] cursor-pointer ${
        selected
          ? 'border-[#B86B77] ring-4 ring-[#B86B77]/12 shadow-[0_12px_28px_-18px_rgba(184,107,119,0.7)]'
          : tooSmall
          ? 'border-[#EFD3D7] bg-[#FFFCFC]'
          : 'border-[#E7DDD5] hover:border-[#CDBDB1] hover:shadow-[0_12px_28px_-20px_rgba(35,31,32,0.35)] hover:-translate-y-0.5'
      }`}
    >
      <div className="relative">
        <BoxVisual box={box} className={`w-full h-28 sm:h-36 rounded-xl ${tooSmall && !selected ? 'opacity-75' : ''}`} />
        <span
          className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center transition-all ${
            selected
              ? 'bg-[#B86B77] text-white scale-100 shadow'
              : 'bg-white/90 text-transparent border border-white scale-90 group-hover:scale-100'
          }`}
          aria-hidden="true"
        >
          <Check className="w-4 h-4" />
        </span>
      </div>

      <div className="px-1 pt-2.5 sm:pt-3 flex flex-col flex-1 min-w-0">
        <p className="text-[0.65625rem] sm:text-[0.6875rem] text-[#8A7E79] tabular-nums truncate">
          {formatDimsCm(specs.internalDimensions)}
        </p>
        <h3 className="mt-0.5 text-[0.84375rem] sm:text-[0.9375rem] font-semibold text-[#231F20] leading-snug break-words">
          {box.name}
        </h3>
        {box.capacityLabel && (
          <p className="mt-0.5 text-[0.71875rem] sm:text-xs text-[#6F6561] line-clamp-2">{box.capacityLabel}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.65625rem] sm:text-[0.6875rem] text-[#5A514D] tabular-nums">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#F7F1EC]">
            <Package className="w-3 h-3 text-[#8A7E79]" />
            {tr(`${specs.maxCapacityUnits} units`, `${num(specs.maxCapacityUnits)} ইউনিট`)}
          </span>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#F7F1EC]">
            <Scale className="w-3 h-3 text-[#8A7E79]" />
            {num(specs.maxWeightKg)} {tr('kg', 'কেজি')}
          </span>
        </div>

        {tooSmall && (
          <p className="mt-1.5 flex items-start gap-1 text-[0.65625rem] sm:text-[0.6875rem] font-medium text-[#A63D49] leading-snug">
            <AlertCircle className="w-3 h-3 shrink-0 mt-px" />
            {tooSmallReason || tr('Some of your items won’t fit', 'আপনার কিছু জিনিস এই বক্সে আঁটবে না')}
          </p>
        )}

        <div className="mt-auto pt-2.5">
          <div className="pt-2.5 border-t border-[#F0E8E1] flex flex-wrap items-center justify-between gap-1.5">
            <PriceText amount={box.basePrice} size="md" />
            <span
              className={`inline-flex items-center gap-1 h-7 px-2.5 sm:px-3 rounded-lg text-[0.71875rem] sm:text-xs font-semibold transition-colors ${
                selected
                  ? 'bg-[#B86B77] text-white'
                  : 'bg-[#F4EDE7] text-[#231F20] group-hover:bg-[#231F20] group-hover:text-white'
              }`}
            >
              {selected && <Check className="w-3.5 h-3.5" />}
              {selected ? tr('Selected', 'বাছাই করা হয়েছে') : tr('Select', 'বেছে নিন')}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
});
