'use client';

import React, { memo, useState } from 'react';
import { AlertCircle, Check, Plus, ShoppingBag } from 'lucide-react';
import type { GiftBoxItem, Product } from '@/types';
import { checkVariantBoxCompatibility, formatWeight, getVariantPhysicalSpecs } from '@/lib/capacityEngine';
import { ProductArtwork } from '@/components/VisualAsset';
import { WishlistButton } from '@/components/WishlistButton';
import { Button, PriceText, QuantityStepper } from '@/components/ui';
import { useLanguage } from '@/context/LanguageContext';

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

  const specs = selectedVariant ? getVariantPhysicalSpecs(product, selectedVariant) : null;
  const compat =
    mode === 'builder' && selectedBox && selectedVariant
      ? checkVariantBoxCompatibility(product, selectedVariant, selectedBox)
      : { compatible: true as const };

  return (
    <article
      className={`group min-w-0 flex flex-col bg-white border rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(35,31,32,0.16)] ${
        !compat.compatible ? 'border-[#EBC7CC]' : 'border-[#E7DDD5]'
      }`}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => onOpenDetail?.(product.slug)}
          className={`relative block aspect-[4/3] w-full overflow-hidden bg-[#F5EFEA] ${onOpenDetail ? 'cursor-pointer' : 'cursor-default'}`}
        >
          <ProductArtwork product={product} className="w-full h-full transition-transform duration-300 group-hover:scale-105" />
        </button>
        {mode === 'shop' && (
          <WishlistButton productId={product.id} size="sm" className="absolute top-2 right-2" />
        )}
      </div>

      <div className="flex flex-col flex-1 p-2.5 sm:p-4 min-w-0">
        <div className="text-xs text-[#6F6561] truncate">
          {product.subcategory || product.brand || product.category}
          {outOfStock && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="text-[#9E3D47] font-medium">{tr('Out of stock', 'স্টক শেষ')}</span>
            </>
          )}
        </div>

        <h3 className="mt-1 type-product-name text-[#231F20] line-clamp-2 sm:line-clamp-1">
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

        <div className="mt-1.5 sm:mt-2 min-h-[28px] sm:min-h-[32px]">
          {product.variants.length > 1 ? (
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
          ) : (
            <p className="text-xs sm:text-[0.8125rem] text-[#6F6561] truncate">
              {selectedVariant?.label || tr('Standard', 'স্ট্যান্ডার্ড')}
            </p>
          )}
        </div>

        {mode === 'builder' && specs && (
          <p className="mt-1 text-xs text-[#6F6561] truncate tabular-nums">
            {specs.isInternalPackaging
              ? tr(
                  `${specs.packingUnits} unit${specs.packingUnits === 1 ? '' : 's'} of space · ${formatWeight(specs.weightGrams)}`,
                  `${num(specs.packingUnits)} ইউনিট · ${num(formatWeight(specs.weightGrams))}`
                )
              : tr(
                  `Goes outside the box · ${formatWeight(specs.weightGrams)}`,
                  `বক্সের বাইরে থাকে · ${num(formatWeight(specs.weightGrams))}`
                )}
          </p>
        )}

        {mode === 'builder' && !compat.compatible && (
          <p className="mt-1 inline-flex items-start gap-1 text-xs font-medium text-[#9E3D47] leading-snug">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{tr('Needs a bigger box', 'বড় বক্স লাগবে')}</span>
          </p>
        )}

        <div className="mt-auto pt-2.5 sm:pt-3 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 border-t border-[#F0E8E1]">
          <PriceText amount={selectedVariant?.price ?? product.basePrice} size="md" />

          {mode === 'builder' && onAdjustBox && selectedVariant ? (
            qtyInBox > 0 ? (
              <QuantityStepper
                value={qtyInBox}
                tone="rose"
                label={product.name}
                onDecrement={() => onAdjustBox(product.id, selectedVariant.id, -1)}
                onIncrement={() => onAdjustBox(product.id, selectedVariant.id, 1)}
                disableIncrement={qtyInBox >= selectedVariant.stock}
              />
            ) : (
              <Button
                variant={compat.compatible ? 'dark' : 'soft'}
                size="xs"
                disabled={outOfStock}
                onClick={() => onAdjustBox(product.id, selectedVariant.id, 1)}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                className="px-2 min-[380px]:px-2.5 sm:px-3"
              >
                <span className="sm:hidden">
                  {compat.compatible ? tr('Add', 'যোগ') : tr('Bigger box', 'বড় বক্স')}
                </span>
                <span className="hidden sm:inline">
                  {compat.compatible
                    ? tr('Add to Box', 'বক্সে যোগ করুন')
                    : tr('Needs Bigger Box', 'বড় বক্স লাগবে')}
                </span>
              </Button>
            )
          ) : (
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
          )}
        </div>

        {mode === 'builder' && qtyInBox > 0 && (
          <div className="mt-1 flex items-center gap-1 text-[0.625rem] sm:text-[0.6875rem] font-medium text-[#9F5561]">
            <Check className="w-3 h-3" />
            <span>{tr(`In box (${qtyInBox})`, `বক্সে আছে (${num(qtyInBox)})`)}</span>
          </div>
        )}
      </div>
    </article>
  );
});
