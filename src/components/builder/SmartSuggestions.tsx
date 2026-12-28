'use client';

import React, { memo } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import type { SmartSuggestionItem } from '@/lib/capacityEngine';
import { formatWeight } from '@/lib/capacityEngine';
import { ProductArtwork } from '@/components/VisualAsset';
import { Button, PriceText } from '@/components/ui';
import { useLanguage } from '@/context/LanguageContext';

export const SmartSuggestions = memo(function SmartSuggestions({
  suggestions,
  remainingUnits,
  remainingWeightGrams,
  onAddSuggestion,
}: {
  suggestions: SmartSuggestionItem[];
  remainingUnits: number;
  remainingWeightGrams: number;
  onAddSuggestion: (item: SmartSuggestionItem) => void;
}) {
  const { tr, num } = useLanguage();
  if (suggestions.length === 0 || remainingUnits <= 0) return null;

  return (
    <section className="mt-6 rounded-2xl border border-[#E7DDD5] bg-[#FCF8F4] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#F7ECEE] text-[#B86B77] flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#231F20]">{tr('Small Add-Ons That Still Fit', 'এখনো আঁটবে এমন ছোট কিছু')}</h3>
            <p className="text-[0.6875rem] text-[#6F6561]">
              {tr(
                `${remainingUnits} unit${remainingUnits === 1 ? '' : 's'} of space and ${formatWeight(remainingWeightGrams)} left in your box`,
                `আপনার বক্সে আরও ${num(remainingUnits)} ইউনিট জায়গা আর ${formatWeight(remainingWeightGrams)} ওজন খালি আছে`
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {suggestions.map((item) => (
          <div
            key={`${item.product.id}-${item.variant.id}`}
            className="flex items-center gap-2.5 rounded-xl bg-white border border-[#E7DDD5] p-2 hover:border-[#C9B3A9] transition-colors min-w-0"
          >
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F5EFEA] shrink-0">
              <ProductArtwork product={item.product} className="w-full h-full" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#231F20] truncate">{item.product.name}</p>
              <p className="text-[0.625rem] text-[#6F6561] truncate">
                {item.variant.label} · {num(item.packingUnits)} {tr('units', 'ইউনিট')} · {formatWeight(item.weightGrams)}
              </p>
              <PriceText amount={item.variant.price} size="xs" className="mt-0.5 block" />
            </div>
            <Button
              variant="dark"
              size="xs"
              onClick={() => onAddSuggestion(item)}
              leftIcon={<Plus className="w-3 h-3" />}
              className="px-2 shrink-0"
            >
              {tr('Add', 'যোগ করুন')}
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
});
