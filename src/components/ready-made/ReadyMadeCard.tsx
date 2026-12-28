'use client';

import React, { memo, useEffect, useState } from 'react';
import { ShoppingBag, SlidersHorizontal } from 'lucide-react';
import type { CatalogSnapshot, ReadyMadeBox } from '@/types';
import { findProductAndVariant } from '@/lib/format';
import { getWrappingPaperStyle, ProductArtwork } from '@/components/VisualAsset';
import { Button, PriceText } from '@/components/ui';
import { useLanguage } from '@/context/LanguageContext';

interface ReadyMadeCardProps {
  edition: ReadyMadeBox;
  catalog: CatalogSnapshot;
  showContents?: boolean;
  customizeLabel?: string;
  onCustomize: (edition: ReadyMadeBox) => void;
  onOrderNow: (edition: ReadyMadeBox) => void;
}

export const ReadyMadeCard = memo(function ReadyMadeCard({
  edition: rm,
  catalog,
  showContents = false,
  customizeLabel = 'Customize',
  onCustomize,
  onOrderNow,
}: ReadyMadeCardProps) {
  const { tr, num } = useLanguage();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  useEffect(() => {
    setHeroImgFailed(false);
  }, [rm.image]);

  const box = catalog.boxes.find((b) => b.id === rm.boxId);
  const paper = catalog.wrappingPapers.find((w) => w.id === rm.wrappingPaperId);
  const bow = catalog.bowStyles.find((b) => b.id === rm.bowStyleId);
  const previewItems = rm.items
    .slice(0, 4)
    .map((sel) => findProductAndVariant(catalog.products, sel.productId, sel.variantId).product)
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const showCustomImage = Boolean(rm.image && !heroImgFailed);

  return (
    <article className="group min-w-0 flex flex-col bg-white border border-[#E7DDD5] rounded-2xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(35,31,32,0.16)]">
      <div
        className="relative aspect-[4/3] w-full flex items-center justify-center p-4 overflow-hidden bg-[#F5EFEA]"
        style={showCustomImage ? undefined : getWrappingPaperStyle(paper)}
      >
        {showCustomImage ? (
          <img
            src={rm.image}
            alt={rm.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <>
            {paper?.image && (
              <img
                src={paper.image}
                alt={paper.name}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="absolute inset-0 w-full h-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                style={{ objectPosition: paper.imagePosition || 'center' }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/10 to-black/10" />
            <div className="relative z-10 grid grid-cols-2 gap-2 w-full max-w-full sm:max-w-[240px]">
              {previewItems.map((prod) => (
                <div
                  key={prod.id}
                  className="aspect-[4/3] rounded-lg overflow-hidden bg-white border-2 border-white shadow-md"
                >
                  <ProductArtwork product={prod} className="w-full h-full" />
                </div>
              ))}
            </div>
            {bow?.image && (
              <img
                src={bow.image}
                alt={bow.name}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="absolute -bottom-1 -right-1 w-16 h-12 rounded-tl-xl object-cover border-t-2 border-l-2 border-white shadow-md z-20"
              />
            )}
          </>
        )}
      </div>

      <div className="p-4 sm:p-5 flex flex-col flex-1 min-w-0">
        <p className="type-label text-[#6F6561]">
          {rm.occasion} ·{' '}
          {showContents
            ? box?.shortDimensions
              ? `${box.shortDimensions} ${tr('in', 'ইঞ্চি')}`
              : tr('Gift box', 'গিফট বক্স')
            : tr(`${rm.items.length} gift${rm.items.length === 1 ? '' : 's'}`, `${num(rm.items.length)}টি উপহার`)}
        </p>
        <h3 className="mt-1 type-subheading text-[#231F20] break-words">
          {rm.name}
        </h3>
        <p className="mt-2 text-sm sm:text-[0.9375rem] text-[#6F6561] leading-[1.6] flex-1 break-words">{rm.description}</p>

        {showContents && (
          <div className="mt-4 pt-4 border-t border-[#F0E8E1] space-y-1">
            <p className="type-label font-semibold text-[#5A514D] mb-1.5">
              {tr('What’s inside:', 'ভেতরে যা আছে:')}
            </p>
            {rm.items.map((sel) => {
              const { product, variant } = findProductAndVariant(catalog.products, sel.productId, sel.variantId);
              if (!product) return null;
              return (
                <p key={`${sel.productId}-${sel.variantId}`} className="text-[0.8125rem] text-[#6F6561] leading-relaxed break-words">
                  {num(sel.quantity)}× {product.name} {variant ? `(${variant.label})` : ''}
                </p>
              );
            })}
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-[#F0E8E1] flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <PriceText amount={rm.price} size="xl" />
            {rm.originalPrice && <PriceText amount={rm.originalPrice} size="xs" strikethrough />}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              fullWidth
              onClick={() => onCustomize(rm)}
              leftIcon={showContents ? <SlidersHorizontal className="w-3.5 h-3.5" /> : undefined}
              className="py-2.5"
            >
              {customizeLabel === 'Edit'
                ? tr('Edit', 'বদলে নিন')
                : customizeLabel === 'Customize'
                ? tr('Customize', 'কাস্টমাইজ')
                : customizeLabel}
            </Button>
            <Button
              variant="primary"
              size="sm"
              fullWidth
              onClick={() => onOrderNow(rm)}
              leftIcon={showContents ? <ShoppingBag className="w-3.5 h-3.5" /> : undefined}
              className="py-2.5"
            >
              {tr('Order Now', 'অর্ডার করুন')}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
});
