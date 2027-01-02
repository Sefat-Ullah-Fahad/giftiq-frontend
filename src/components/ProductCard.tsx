'use client';

import React, { memo, useState } from 'react';
import { AlertCircle, BadgeCheck, Check, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import type { GiftBoxItem, Product } from '@/types';
import { checkVariantBoxCompatibility } from '@/lib/capacityEngine';
import { ProductArtwork } from '@/components/VisualAsset';
import { WishlistButton } from '@/components/WishlistButton';
import { Button, PriceText, QuantityStepper } from '@/components/ui';
import { useLanguage } from '@/context/LanguageContext';

/** At or below this many pieces left, the card warns that stock is running low. */
const LOW_STOCK_AT = 5;

interface ProductCardProps {
  product: Product;
  mode: 'builder' | 'shop';
  selectedBox?: GiftBoxItem | null;
  getQtyInBox?: (productId: string, variantId: string) => number;
  onAdjustBox?: (productId: string, variantId: string, delta: number) => void;
  onAddToCart?: (product: Product, variantId: string) => void;
  onOpenDetail?: (slug: string) => void;
}

export const ProductCard = memo(function ProductCard({
  product,
  mode,
  selectedBox,
  getQtyInBox,
  onAdjustBox,
  onAddToCart,
  onOpenDetail,
}: ProductCardProps) {
  const { tr, num } = useLanguage();
  const [variantId, setVariantId] = useState(product.variants[0]?.id || '');
  const selectedVariant = product.variants.find((v) => v.id === variantId) || product.variants[0];
  const qtyInBox = mode === 'builder' && getQtyInBox && selectedVariant ? getQtyInBox(product.id, selectedVariant.id) : 0;
  const outOfStock = !product.isAvailable || (selectedVariant ? selectedVariant.stock <= 0 : product.stock <= 0);

  const stockLeft = selectedVariant ? selectedVariant.stock : product.stock;
  const lowStock = !outOfStock && stockLeft > 0 && stockLeft <= LOW_STOCK_AT;
  const brand = (product.company || product.brand || '').trim();
  const sizeLabel = (product.variants.length > 1 ? '' : product.weight || selectedVariant?.label || '').trim();
  const compat =
    mode === 'builder' && selectedBox && selectedVariant
      ? checkVariantBoxCompatibility(product, selectedVariant, selectedBox)
      : { compatible: true as const };

  return (
    <article
      className={`group min-w-0 flex flex-col bg-white border rounded-2xl overflow-hidden transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(35,31,32,0.28)] ${
        !compat.compatible
          ? 'border-[#EBC7CC]'
          : qtyInBox > 0
          ? 'border-[#B86B77] ring-1 ring-[#B86B77]/30'
          : 'border-[#E7DDD5] hover:border-[#D9C6BC]'
      }`}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => onOpenDetail?.(product.slug)}
          aria-label={onOpenDetail ? tr(`View details of ${product.name}`, `${product.name}-এর বিস্তারিত দেখুন`) : undefined}
          className={`relative block ${mode === 'builder' ? 'aspect-[4/3]' : 'aspect-square'} w-full overflow-hidden ${mode === 'builder' ? 'bg-gradient-to-b from-[#FBF3F2] to-white' : 'bg-white border-b border-[#F0E8E1]'} ${onOpenDetail ? 'cursor-pointer' : 'cursor-default'}`}
        >
          <ProductArtwork
            product={product}
            fit="contain"
            className={`w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.04] ${outOfStock ? 'opacity-60 grayscale-[35%]' : ''}`}
          />
        </button>

        {/* Status badges on the picture */}
        <div className="pointer-events-none absolute top-2 left-2 flex flex-col items-start gap-1">
          {outOfStock ? (
            <span className="rounded-full bg-[#231F20]/85 px-2 py-0.5 text-[0.625rem] sm:text-[0.6875rem] font-semibold text-white">
              {tr('Out of stock', 'স্টক শেষ')}
            </span>
          ) : lowStock ? (
            <span className="rounded-full bg-[#9E3D47] px-2 py-0.5 text-[0.625rem] sm:text-[0.6875rem] font-semibold text-white tabular-nums">
              {tr(`Only ${stockLeft} left`, `মাত্র ${num(stockLeft)}টি বাকি`)}
            </span>
          ) : null}
          {mode === 'builder' && qtyInBox > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#B86B77] px-2 py-0.5 text-[0.625rem] sm:text-[0.6875rem] font-semibold text-white shadow-sm tabular-nums">
              <Check className="w-3 h-3" aria-hidden="true" />
              {tr(`In box · ${qtyInBox}`, `বক্সে · ${num(qtyInBox)}`)}
            </span>
          )}
          {product.isFeatured && !outOfStock && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[0.625rem] sm:text-[0.6875rem] font-semibold text-[#9F5561] shadow-sm">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              {tr('Featured', 'বাছাই করা')}
            </span>
          )}
        </div>

        <WishlistButton productId={product.id} size="sm" className="absolute top-2 right-2" />
      </div>

      {mode === 'builder' ? (
        <div className="flex flex-col flex-1 p-3 sm:p-3.5 min-w-0">
          <h3 className="text-[0.8125rem] sm:text-sm xl:text-[0.9375rem] leading-snug text-[#231F20] font-semibold line-clamp-2 min-h-[2.6em]">{product.name}</h3>
          <p className="mt-0.5 text-[0.6875rem] sm:text-xs text-[#8E817A] truncate">
            {brand || product.subcategory || '\u00A0'}
          </p>

          {product.variants.length > 1 && (
            <select
              aria-label={tr(`Choose an option for ${product.name}`, `${product.name}-এর সাইজ বা ধরন বেছে নিন`)}
              value={selectedVariant?.id || ''}
              onChange={(e) => setVariantId(e.target.value)}
              className="mt-2 w-full text-xs sm:text-[0.8125rem] text-[#3C3532] bg-[#FBF7F5] border border-[#EDE2DC] rounded-lg px-2 py-1.5 focus:border-[#B86B77]"
            >
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          )}

          {!compat.compatible && (
            <p className="mt-1.5 inline-flex items-start gap-1 text-xs font-medium text-[#9E3D47] leading-snug">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{tr('Needs a bigger box', 'বড় বক্স লাগবে')}</span>
            </p>
          )}

          <div className="flex-1 min-h-2" />
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <PriceText amount={selectedVariant?.price ?? product.basePrice} size="md" className="text-[#B86B77]" />
            {sizeLabel && (
              <span className="max-w-full truncate rounded-md border border-[#EDE2DC] px-1.5 py-0.5 text-[0.625rem] sm:text-[0.6875rem] text-[#6F6561] tabular-nums">
                {sizeLabel}
              </span>
            )}
            {!outOfStock && !lowStock && (
              <span className="ml-auto hidden min-[420px]:inline-flex items-center gap-1 rounded-full bg-[#EEF6EF] px-1.5 py-0.5 text-[0.625rem] font-medium text-[#2F6B3B]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3E8E4F]" aria-hidden="true" />
                {tr('In stock', 'স্টকে আছে')}
              </span>
            )}
          </div>

          {onAdjustBox && selectedVariant && (
            <div className="mt-2.5">
              {qtyInBox > 0 ? (
                <div className="flex items-center justify-center rounded-xl bg-[#F7ECEE] p-1">
                  <QuantityStepper
                    value={qtyInBox}
                    tone="rose"
                    label={product.name}
                    onDecrement={() => onAdjustBox(product.id, selectedVariant.id, -1)}
                    onIncrement={() => onAdjustBox(product.id, selectedVariant.id, 1)}
                    disableIncrement={qtyInBox >= selectedVariant.stock}
                  />
                </div>
              ) : (
                <Button
                  variant={compat.compatible ? 'primary' : 'soft'}
                  size="sm"
                  fullWidth
                  disabled={outOfStock}
                  onClick={() => onAdjustBox(product.id, selectedVariant.id, 1)}
                  leftIcon={compat.compatible ? <ShoppingBag className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  className="rounded-xl"
                >
                  {outOfStock
                    ? tr('Out of stock', 'স্টক শেষ')
                    : compat.compatible
                    ? tr('Add to Box', 'বক্সে যোগ করুন')
                    : tr('Needs bigger box', 'বড় বক্স লাগবে')}
                </Button>
              )}
            </div>
          )}
        </div>
      ) : (
      <div className="flex flex-col flex-1 p-3 sm:p-4 min-w-0">
        {brand ? (
          <p className="flex items-center gap-1 text-[0.6875rem] sm:text-xs font-semibold uppercase tracking-[0.06em] text-[#9F5561] min-w-0">
            <BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate" title={brand}>{brand}</span>
          </p>
        ) : (
          <p className="text-[0.6875rem] sm:text-xs text-[#8A756E] truncate">{product.subcategory || '\u00A0'}</p>
        )}

        <h3 className="mt-1 type-product-name text-[#231F20] line-clamp-2 min-h-[2.5em]">
          {onOpenDetail ? (
            <button
              type="button"
              onClick={() => onOpenDetail(product.slug)}
              className="hover:text-[#B86B77] text-left transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          ) : (
            product.name
          )}
        </h3>

        {/* Type and size, so shoppers know exactly what they get */}
        {(brand && product.subcategory) || sizeLabel ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {brand && product.subcategory && (
              <span className="max-w-full truncate rounded-md bg-[#F7F2EE] px-1.5 py-0.5 text-[0.625rem] sm:text-[0.6875rem] text-[#6F6561]">
                {product.subcategory}
              </span>
            )}
            {sizeLabel && (
              <span className="max-w-full truncate rounded-md bg-[#F7F2EE] px-1.5 py-0.5 text-[0.625rem] sm:text-[0.6875rem] text-[#6F6561] tabular-nums">
                {sizeLabel}
              </span>
            )}
          </div>
        ) : null}

        {product.variants.length > 1 && (
          <div className="mt-2">
            <select
              aria-label={tr(`Choose an option for ${product.name}`, `${product.name}-এর সাইজ বা ধরন বেছে নিন`)}
              value={selectedVariant?.id || ''}
              onChange={(e) => setVariantId(e.target.value)}
              className="w-full text-xs sm:text-[0.8125rem] text-[#3C3532] bg-[#FAF6F2] border border-[#E7DDD5] rounded-md px-2 py-1.5 focus:border-[#B86B77]"
            >
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex-1 min-h-2" />
        <div className="pt-2.5 sm:pt-3 mt-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 border-t border-[#F0E8E1]">
          <PriceText amount={selectedVariant?.price ?? product.basePrice} size="md" />

            <Button
              variant="dark"
              size="xs"
              disabled={outOfStock}
              onClick={() => selectedVariant && onAddToCart?.(product, selectedVariant.id)}
              leftIcon={<ShoppingBag className="w-3.5 h-3.5" />}
              className="px-2 min-[380px]:px-2.5 sm:px-3"
            >
              {tr('Add', 'যোগ')}
            </Button>
        </div>

      </div>
      )}
    </article>
  );
});
