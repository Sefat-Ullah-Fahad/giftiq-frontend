'use client';

import React, { memo, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import type { BowStyle, CardDesign, RibbonColor, RibbonType, WrappingPaper } from '@/types';
import { getWrappingPaperStyle } from '@/components/VisualAsset';
import { PriceText } from '@/components/ui';
import { useLanguage } from '@/context/LanguageContext';
import { optimizedImage } from '@/lib/imageUrl';

export const WrapPaperCard = memo(function WrapPaperCard({
  paper,
  selected,
  onSelect,
}: {
  paper: WrappingPaper;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const { tr } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => onSelect(paper.id)}
      className={`text-left group min-w-0 flex flex-col bg-white rounded-xl border overflow-hidden transition-all cursor-pointer ${
        selected
          ? 'border-[#B86B77] ring-2 ring-[#B86B77]/20 shadow-sm'
          : 'border-[#E7DDD5] hover:border-[#C9B3A9]'
      }`}
    >
      <div
        className="relative w-full aspect-[4/3] border-b border-[#E7DDD5]/70 overflow-hidden"
        style={getWrappingPaperStyle(paper)}
      >
        {paper.image && (
          <img
            src={optimizedImage(paper.image, 400)}
            alt={paper.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            style={{ objectPosition: paper.imagePosition || 'center' }}
          />
        )}
        {paper.price === 0 && (
          <span className="absolute top-2 left-2 px-2 py-0.5 text-[0.625rem] font-semibold bg-white/95 text-[#231F20] rounded shadow-xs">
            {tr('Free', 'ফ্রি')}
          </span>
        )}
        {selected && (
          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#B86B77] text-white flex items-center justify-center shadow">
            <Check className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
      <div className="p-2.5 sm:p-3.5 flex flex-col flex-1 min-w-0">
        <p className="text-[0.625rem] sm:text-[0.6875rem] text-[#6F6561] truncate">{paper.color}</p>
        <h3 className="text-xs sm:text-sm font-semibold text-[#231F20] mt-0.5 break-words">{paper.name}</h3>
        <div className="mt-auto pt-2">
          <PriceText amount={paper.price} size="sm" freeLabel={tr('Free', 'ফ্রি')} />
        </div>
      </div>
    </button>
  );
});

export const RibbonTypeCard = memo(function RibbonTypeCard({
  ribbon,
  selected,
  onSelect,
}: {
  ribbon: RibbonType;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(ribbon.id)}
      className={`min-w-0 flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
        selected
          ? 'bg-[#FBF4F5] border-[#B86B77] ring-1 ring-[#B86B77]/30'
          : 'bg-white border-[#E7DDD5] hover:border-[#C9B3A9]'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {ribbon.image && (
          <img
            src={optimizedImage(ribbon.image, 400)}
            alt={ribbon.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="w-14 h-14 rounded-lg object-cover border border-[#E7DDD5] shrink-0 bg-[#F5EFEA]"
            style={{ objectPosition: ribbon.imagePosition || 'center' }}
          />
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#231F20] break-words">{ribbon.name}</p>
          <p className="text-xs text-[#6F6561] mt-0.5 break-words">{ribbon.description}</p>
        </div>
      </div>
      <PriceText amount={ribbon.price} size="sm" />
    </button>
  );
});

export const RibbonColorSwatch = memo(function RibbonColorSwatch({
  color,
  selected,
  onSelect,
}: {
  color: RibbonColor;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const light = ['#F6F4F0', '#EDE2D0', '#F3C6CF', '#D8C2B8'].includes(color.hex);
  return (
    <button
      type="button"
      onClick={() => onSelect(color.id)}
      className={`min-w-0 flex flex-col items-center gap-2 p-2.5 rounded-xl border transition-all cursor-pointer ${
        selected
          ? 'bg-[#FBF4F5] border-[#B86B77] ring-1 ring-[#B86B77]/30'
          : 'bg-white border-[#E7DDD5] hover:border-[#C9B3A9]'
      }`}
    >
      <span
        className="w-10 h-10 rounded-full border border-black/10 shadow-inner flex items-center justify-center"
        style={{ background: `linear-gradient(135deg, ${color.sheenHex}, ${color.hex})` }}
      >
        {selected && <Check className="w-4 h-4" style={{ color: light ? '#231F20' : '#FFFFFF' }} />}
      </span>
      <span className="text-[0.6875rem] font-medium text-[#231F20] text-center leading-tight break-words">
        {color.name}
      </span>
    </button>
  );
});

export const BowStyleCard = memo(function BowStyleCard({
  bow,
  selected,
  selectedRibbonColor,
  onSelect,
}: {
  bow: BowStyle;
  selected: boolean;
  selectedRibbonColor: RibbonColor | null;
  onSelect: (id: string) => void;
}) {
  const { tr } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => onSelect(bow.id)}
      className={`group min-w-0 flex flex-col rounded-xl border overflow-hidden text-center transition-all cursor-pointer ${
        selected
          ? 'bg-[#FBF4F5] border-[#B86B77] ring-1 ring-[#B86B77]/30'
          : 'bg-white border-[#E7DDD5] hover:border-[#C9B3A9]'
      }`}
    >
      <div className="relative w-full aspect-[4/3] bg-[#F5EFEA] overflow-hidden border-b border-[#E7DDD5]/70">
        {bow.image && (
          <img
            src={optimizedImage(bow.image, 400)}
            alt={bow.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
        {selected && (
          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#B86B77] text-white flex items-center justify-center shadow">
            <Check className="w-3.5 h-3.5" />
          </span>
        )}
        {selectedRibbonColor && (
          <span
            className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/90 text-[0.625rem] font-medium text-[#231F20] shadow-xs"
            title={tr(`In ${selectedRibbonColor.name}`, `${selectedRibbonColor.name} রঙে`)}
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
              style={{ backgroundColor: selectedRibbonColor.hex }}
            />
            <span className="truncate">{selectedRibbonColor.name}</span>
          </span>
        )}
      </div>
      <div className="p-2.5 sm:p-3.5 flex flex-col flex-1 items-center min-w-0">
        <p className="text-xs sm:text-sm font-semibold text-[#231F20] break-words">{bow.name}</p>
        <p className="mt-0.5 text-[0.625rem] sm:text-[0.6875rem] text-[#6F6561] flex-1 break-words">{bow.description}</p>
        <div className="mt-2">
          <PriceText amount={bow.price} size="sm" />
        </div>
      </div>
    </button>
  );
});

export const CardDesignOption = memo(function CardDesignOption({
  card,
  displayPrice,
  selected,
  onSelect,
}: {
  card: CardDesign;
  displayPrice: number;
  selected: boolean;
  onSelect: (card: CardDesign) => void;
}) {
  const { tr } = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [card.image]);

  return (
    <button
      type="button"
      onClick={() => onSelect(card)}
      className={`min-w-0 text-left p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer ${
        selected
          ? 'border-[#B86B77] ring-2 ring-[#B86B77]/20 bg-[#FBF4F5]'
          : 'border-[#E7DDD5] bg-white hover:border-[#C9B3A9]'
      }`}
    >
      <div
        className="h-14 rounded-lg border mb-2 flex items-center justify-center text-xs font-semibold overflow-hidden"
        style={{ backgroundColor: card.bgHex, borderColor: card.borderHex, color: card.textHex }}
      >
        {card.image && !imgFailed ? (
          <img
            src={optimizedImage(card.image, 400)}
            alt={card.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          'Aa'
        )}
      </div>
      <p className="text-xs font-semibold text-[#231F20] line-clamp-1">{card.name}</p>
      <div className="mt-0.5">
        <PriceText amount={displayPrice} size="xs" freeLabel={tr('Free', 'ফ্রি')} className="text-[#6F6561] font-medium" />
      </div>
    </button>
  );
});
