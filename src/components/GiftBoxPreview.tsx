'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PackageOpen, Gift, Mail, AlertCircle } from 'lucide-react';
import { CatalogSnapshot, GiftBoxConfig } from '../types';
import { findProductAndVariant } from '../lib/format';
import { enabledFixedSteps } from '../lib/builderSteps';
import { useLanguage } from '../context/LanguageContext';
import { BowSvg, getBoxColors, ProductArtwork } from './VisualAsset';
import { optimizedImage } from '@/lib/imageUrl';

interface GiftBoxPreviewProps {
  config: GiftBoxConfig;
  catalog: CatalogSnapshot;
  compact?: boolean;
}

export function GiftBoxPreview({ config, catalog, compact = false }: GiftBoxPreviewProps) {
  const { tr, num } = useLanguage();
  const [viewMode, setViewMode] = useState<'wrapped' | 'open'>('wrapped');

  const box = catalog.boxes.find((b) => b.id === config.boxId) || null;
  const paper = catalog.wrappingPapers.find((w) => w.id === config.wrappingPaperId) || null;
  const ribbonType = catalog.ribbonTypes.find((r) => r.id === config.ribbonTypeId) || null;
  const ribbonColor = catalog.ribbonColors.find((c) => c.id === config.ribbonColorId) || null;
  const bow = catalog.bowStyles.find((b) => b.id === config.bowStyleId) || null;
  const card = catalog.cardDesigns.find((c) => c.id === config.messageCard.designId) || null;

  const boxColors = getBoxColors(box?.colorKey);
  const ribbonHex = ribbonColor?.hex || '#D8C2B8';
  const ribbonSheen = ribbonColor?.sheenHex || '#EEE0D9';
  const isLong = box?.isLongBox;

  const selectedEntries = config.selectedProducts
    .map((sel) => {
      const { product, variant } = findProductAndVariant(catalog.products, sel.productId, sel.variantId);
      return product ? { product, variant, quantity: sel.quantity } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const totalItems = config.selectedProducts.reduce((sum, i) => sum + i.quantity, 0);
  const maxItems = box?.maxItems ?? 0;
  const capacityPct = maxItems > 0 ? Math.min(100, Math.round((totalItems / maxItems) * 100)) : 0;
  const isFull = maxItems > 0 && totalItems >= maxItems;
  const isAlmostFull = maxItems > 0 && !isFull && maxItems - totalItems === 1;

  // Auto-switch preview mode so the user immediately sees the change they just made:
  // - Selecting/changing box, wrap, ribbon, or bow -> Wrapped demo view
  // - Adding a chocolate / gift item -> Inside view
  const prevRef = useRef({
    boxId: config.boxId,
    wrappingPaperId: config.wrappingPaperId,
    ribbonKey: `${config.ribbonTypeId || ''}|${config.ribbonColorId || ''}|${config.bowStyleId || ''}`,
    totalItems,
  });

  useEffect(() => {
    const prev = prevRef.current;
    const ribbonKey = `${config.ribbonTypeId || ''}|${config.ribbonColorId || ''}|${config.bowStyleId || ''}`;
    if (
      prev.boxId !== config.boxId ||
      prev.wrappingPaperId !== config.wrappingPaperId ||
      prev.ribbonKey !== ribbonKey
    ) {
      setViewMode('wrapped');
    } else if (totalItems > prev.totalItems) {
      setViewMode('open');
    }
    prevRef.current = {
      boxId: config.boxId,
      wrappingPaperId: config.wrappingPaperId,
      ribbonKey,
      totalItems,
    };
  }, [config.boxId, config.wrappingPaperId, config.ribbonTypeId, config.ribbonColorId, config.bowStyleId, totalItems]);

  const hasWrap = Boolean(paper);
  const hasRibbon = Boolean(ribbonColor || ribbonType);

  return (
    <div className="@container rounded-xl bg-[#F6F0EB] border border-[#E7DDD5] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 xl:px-3.5 py-2.5 border-b border-[#E7DDD5]/80 bg-[#FFFFFF]/75">
        {/* When the frame is narrow the label hides and the toggle takes the whole row instead of being squeezed. */}
        <span className="hidden @[18rem]:inline text-xs font-medium text-[#5A514D] whitespace-nowrap shrink-0">
          {tr('Live Preview', 'লাইভ প্রিভিউ')}
        </span>
        <div className="flex w-full @[18rem]:w-auto items-center gap-0.5 p-0.5 rounded-md bg-[#F0E8E1]">
          <button
            type="button"
            onClick={() => setViewMode('wrapped')}
            className={`inline-flex items-center justify-center gap-1 px-2 xl:px-2.5 py-1 text-[0.6875rem] font-medium rounded transition-colors cursor-pointer whitespace-nowrap flex-1 @[18rem]:flex-none ${
              viewMode === 'wrapped' ? 'bg-white text-[#231F20] shadow-xs' : 'text-[#6F6561] hover:text-[#231F20]'
            }`}
          >
            <Gift className="w-3 h-3" />
            {tr('Wrapped', 'র‍্যাপ করা')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('open')}
            className={`inline-flex items-center justify-center gap-1 px-2 xl:px-2.5 py-1 text-[0.6875rem] font-medium rounded transition-colors cursor-pointer whitespace-nowrap flex-1 @[18rem]:flex-none ${
              viewMode === 'open' ? 'bg-white text-[#231F20] shadow-xs' : 'text-[#6F6561] hover:text-[#231F20]'
            }`}
          >
            <PackageOpen className="w-3 h-3" />
            {tr('Inside', 'ভেতরে')}
            {totalItems > 0 && (
              <span className={`ml-0.5 px-1 rounded-full text-[0.5625rem] font-semibold tabular-nums ${
                isFull ? 'bg-[#B86B77] text-white' : 'bg-[#E7DDD5] text-[#231F20]'
              }`}>
                {num(totalItems)}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className={`relative flex flex-col items-center justify-center p-4 sm:p-5 paper-texture ${compact ? 'min-h-[195px]' : 'min-h-[240px]'}`}>
        {viewMode === 'wrapped' ? (
          <div className="relative flex flex-col items-center justify-center w-full">
            {/* Soft tabletop box canvas showing the REAL box photo or REAL wrapping paper photo */}
            <div
              className="relative rounded-lg shadow-[0_18px_36px_-12px_rgba(35,31,32,0.3)] border transition-all duration-300 overflow-hidden"
              style={{
                width: isLong ? 228 : 204,
                height: isLong ? 106 : 152,
                backgroundColor: box ? boxColors.body : '#EDE4DC',
                borderColor: box ? boxColors.stroke : '#DDD2C8',
              }}
            >
              {/* Layer 1: Base selected box photo (always shown if box selected & no wrap yet) */}
              {box && !hasWrap && (
                <>
                  {box.image ? (
                    <img
                      src={optimizedImage(box.image, 900)}
                      alt={box.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="absolute inset-0 w-full h-full object-cover"
                      style={{ objectPosition: box.imagePosition || 'center' }}
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                  <div className="relative z-10 h-full w-full flex flex-col items-center justify-end p-2.5 text-center">
                    <span className="px-2 py-0.5 rounded bg-black/45 backdrop-blur-[2px] text-[0.625rem] font-medium text-white">
                      {box.name} · {box.shortDimensions} {tr('in', 'ইঞ্চি')}
                    </span>
                  </div>
                </>
              )}

              {/* Layer 1 (No box chosen yet) */}
              {!box && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center">
                  <Gift className="w-6 h-6 text-[#9C8B84] mb-1.5" strokeWidth={1.5} />
                  <span className="font-display text-sm font-medium text-[#3B3330]">{tr('Choose a Box', 'বক্স বেছে নিন')}</span>
                  <span className="mt-0.5 text-[0.625rem] font-mono text-[#7C706B]">{tr('Start at Step 1', 'ধাপ ১ থেকে শুরু করুন')}</span>
                </div>
              )}

              {/* Layer 2: Wrapping paper REAL photo wrapped smoothly over the box */}
              {hasWrap && paper && (
                <>
                  {paper.image ? (
                    <img
                      src={optimizedImage(paper.image, 900)}
                      alt={paper.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="absolute inset-0 w-full h-full object-cover scale-[1.45] origin-[82%_50%] transition-all duration-300"
                    />
                  ) : (
                    <div
                      className="absolute inset-0"
                      style={{ backgroundColor: paper.swatchPrimary }}
                    />
                  )}
                  {/* Subtle 3D box lid fold & specular lighting so it reads unmistakably as a wrapped box */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, transparent 42%, rgba(0,0,0,0.18) 100%)',
                    }}
                  />
                  {/* Subtle top-lid seam line */}
                  <div className="pointer-events-none absolute left-0 right-0 top-[22%] h-px bg-white/30 shadow-[0_1px_2px_rgba(0,0,0,0.22)]" />
                  {/* Small corner badge showing the box underneath */}
                  {box && (
                    <span className="absolute top-1.5 left-1.5 z-10 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/55 backdrop-blur-[2px] text-[0.5625rem] font-medium text-white shadow-xs">
                      {box.image && (
                        <span className="w-3 h-3 rounded-[2px] overflow-hidden shrink-0 border border-white/40">
                          <img
                            src={optimizedImage(box.image, 900)}
                            alt=""
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.parentElement?.classList.add('hidden');
                            }}
                            className="w-full h-full object-cover"
                          />
                        </span>
                      )}
                      {box.shortDimensions} {tr('in', 'ইঞ্চি')}
                    </span>
                  )}
                </>
              )}

              {/* Layer 3: Cross Ribbon Straps */}
              {hasRibbon && (
                <>
                  <div
                    className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 shadow-xs transition-all duration-200 z-10"
                    style={{
                      width: ribbonType?.textureStyle === 'luxury' ? 26 : ribbonType?.textureStyle === 'organza' ? 16 : 20,
                      background:
                        ribbonType?.textureStyle === 'velvet'
                          ? ribbonHex
                          : `linear-gradient(90deg, ${ribbonHex} 0%, ${ribbonSheen} 48%, ${ribbonHex} 100%)`,
                      opacity: ribbonType?.textureStyle === 'organza' ? 0.78 : 1,
                    }}
                  />
                  <div
                    className="absolute left-0 right-0 top-1/2 -translate-y-1/2 shadow-xs transition-all duration-200 z-10"
                    style={{
                      height: ribbonType?.textureStyle === 'luxury' ? 24 : ribbonType?.textureStyle === 'organza' ? 16 : 18,
                      background:
                        ribbonType?.textureStyle === 'velvet'
                          ? ribbonHex
                          : `linear-gradient(180deg, ${ribbonHex} 0%, ${ribbonSheen} 48%, ${ribbonHex} 100%)`,
                      opacity: ribbonType?.textureStyle === 'organza' ? 0.78 : 1,
                    }}
                  />
                </>
              )}

              {/* Layer 4: Bow */}
              {(bow || hasRibbon) && (
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none drop-shadow-md">
                  <BowSvg
                    color={ribbonColor}
                    styleKey={bow?.styleKey || 'classic'}
                    className={bow?.styleKey === 'luxury-large' ? 'w-28 h-20' : 'w-22 h-15'}
                  />
                </div>
              )}

              {/* Layer 5: Tucked Message Card Corner */}
              {config.messageCard.message.trim().length > 0 && card && (
                <div
                  className="absolute right-2 bottom-2 z-20 rotate-3 rounded border px-1.5 py-0.5 shadow-sm flex items-center gap-1"
                  style={{
                    backgroundColor: card.bgHex,
                    borderColor: card.borderHex,
                    color: card.textHex,
                  }}
                >
                  <Mail className="w-2.5 h-2.5" />
                  <span className="text-[0.5625rem] font-medium">{tr('Card', 'কার্ড')}</span>
                </div>
              )}
            </div>

            {/* Quick thumbnail strip of chocolates/gifts inside the box even while in Wrapped mode */}
            {selectedEntries.length > 0 && (
              <button
                type="button"
                onClick={() => setViewMode('open')}
                className="mt-3 w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/85 border border-[#E7DDD5] hover:border-[#B86B77] transition-colors cursor-pointer"
              >
                <div className="flex items-center -space-x-1.5 overflow-hidden">
                  {selectedEntries.slice(0, 5).map(({ product }) => (
                    <span
                      key={product.id}
                      className="w-6 h-6 rounded-md overflow-hidden border border-white shadow-xs bg-white shrink-0"
                    >
                      <ProductArtwork product={product} className="w-full h-full" />
                    </span>
                  ))}
                  {selectedEntries.length > 5 && (
                    <span className="w-6 h-6 rounded-md bg-[#F4EDE7] border border-white text-[0.5625rem] font-semibold text-[#5A514D] flex items-center justify-center shrink-0">
                      +{selectedEntries.length - 5}
                    </span>
                  )}
                </div>
                <span className="text-[0.625rem] font-medium text-[#5A514D] whitespace-nowrap">
                  {tr(`See inside (${totalItems})`, `ভেতরে দেখুন (${num(totalItems)})`)}
                </span>
              </button>
            )}
          </div>
        ) : (
          /* OPEN INSIDE VIEW: Shows selected box photo border + exact chocolates/items inside */
          <div
            className="relative w-full rounded-lg border-[3px] p-2 shadow-inner overflow-hidden transition-colors"
            style={{
              borderColor: box ? boxColors.body : '#D8CCC2',
              backgroundColor: box ? boxColors.inner : '#EFEAE4',
              minHeight: 160,
            }}
          >
            {/* Subtle real box photo peek along the frame */}
            {box?.image && (
              <img
                src={optimizedImage(box.image, 900)}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
              />
            )}
            <div className="relative z-10 rounded-md bg-[#FAF6F2]/94 border border-[#E7DDD5] p-2.5 min-h-[138px] flex flex-col justify-center">
              {selectedEntries.length === 0 ? (
                <div className="text-center py-4 text-xs text-[#6F6561]">
                  <p className="font-medium text-[#231F20]">{tr('Your box is empty', 'বক্সটি এখনো খালি')}</p>
                  <p className="mt-1">
                    {box
                      ? tr(`This box holds up to ${box.maxItems} item${box.maxItems === 1 ? '' : 's'}. Add chocolates or gifts to fill it.`, `এই বক্সে ${num(box.maxItems)}টি পর্যন্ত জিনিস রাখা যায়। চকলেট বা উপহার যোগ করুন।`)
                      : tr('Pick a box first, then add gifts in Steps 4–6.', 'আগে একটি বক্স বেছে নিন, তারপর ধাপ ৪–৬-এ উপহার যোগ করুন।')}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[0.625rem] text-[#6F6561]">
                    <span className="font-medium text-[#231F20]">{tr(`Inside ${box ? box.name : 'your box'}`, `${box ? box.name : 'আপনার বক্স'}-এর ভেতরে`)}</span>
                    <span className={`font-semibold tabular-nums ${isFull ? 'text-[#A63D49]' : 'text-[#5A514D]'}`}>
                      {num(totalItems)}/{maxItems ? num(maxItems) : '∞'} {tr('added', 'টি রাখা হয়েছে')}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {selectedEntries.slice(0, 9).map(({ product, quantity }) => (
                      <div
                        key={product.id}
                        className="relative rounded-md overflow-hidden bg-white border border-[#E7DDD5] aspect-square shadow-xs"
                        title={`${product.name} × ${quantity}`}
                      >
                        <ProductArtwork product={product} className="w-full h-full" />
                        <span className="absolute bottom-0.5 right-0.5 text-[0.5625rem] font-mono font-bold text-[#231F20] bg-white/92 px-1 rounded shadow-xs">
                          ×{num(quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                  {selectedEntries.length > 9 && (
                    <p className="text-center text-[0.625rem] text-[#6F6561]">
                      {tr(`+${selectedEntries.length - 9} more inside`, `ভেতরে আরও ${num(selectedEntries.length - 9)}টি জিনিস`)}
                    </p>
                  )}
                  <ul className="space-y-0.5 pt-1 border-t border-[#E7DDD5]">
                    {selectedEntries.map(({ product, variant, quantity }) => (
                      <li key={`${product.id}-${variant?.id ?? ''}`} className="flex items-center justify-between gap-2 text-[0.6875rem] text-[#3B3330]">
                        <span className="truncate">{product.name}{variant?.label ? ` · ${variant.label}` : ''}</span>
                        <span className="font-mono font-semibold shrink-0">×{num(quantity)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Design checklist: exactly what the box looks like, part by part */}
        <ul className="mt-3 w-full grid grid-cols-1 gap-1 text-[0.6875rem] xl:text-xs">
          {[
            {
              key: 'box',
              label: tr('Box', 'বক্স'),
              value: box ? `${box.name} (${box.shortDimensions} ${tr('in', 'ইঞ্চি')})` : null,
              swatch: box ? boxColors.body : null,
            },
            {
              key: 'wrap',
              label: tr('Wrapping paper', 'র‍্যাপিং পেপার'),
              value: paper ? paper.name : null,
              swatch: paper ? paper.swatchPrimary : null,
            },
            {
              key: 'ribbon',
              label: tr('Ribbon', 'রিবন'),
              value: ribbonColor ? `${ribbonColor.name}${ribbonType ? ` · ${ribbonType.name}` : ''}` : null,
              swatch: ribbonColor ? ribbonColor.hex : null,
            },
            {
              key: 'bow',
              label: tr('Bow', 'বো'),
              value: bow ? bow.name : null,
              swatch: null as string | null,
            },
            {
              key: 'card',
              label: tr('Message card', 'মেসেজ কার্ড'),
              value: config.messageCard.message.trim() ? (card ? card.name : tr('Written', 'লেখা হয়েছে')) : null,
              swatch: card ? card.bgHex : null,
            },
          ]
            .filter((row) => {
              const on = enabledFixedSteps(catalog);
              if (row.key === 'wrap') return on.wrap;
              if (row.key === 'ribbon' || row.key === 'bow') return on.ribbon;
              if (row.key === 'card') return on.card;
              return true;
            })
            .map((row) => (
            <li
              key={row.key}
              className="flex items-center gap-2 rounded-md bg-white/70 border border-[#EFE5DD] px-2 py-1"
            >
              <span
                className={`w-3.5 h-3.5 rounded-full shrink-0 border flex items-center justify-center text-[0.5rem] font-bold ${
                  row.value ? 'bg-[#4E8B5F] border-[#4E8B5F] text-white' : 'bg-transparent border-[#CFC2B9] text-transparent'
                }`}
                aria-hidden="true"
              >
                ✓
              </span>
              <span className="text-[#6F6561] shrink-0">{row.label}</span>
              <span className="ml-auto flex items-center gap-1.5 min-w-0">
                {row.swatch && (
                  <span
                    className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                    style={{ backgroundColor: row.swatch }}
                  />
                )}
                <span className={`truncate ${row.value ? 'font-medium text-[#231F20]' : 'text-[#A09790] italic'}`}>
                  {row.value || tr('Not chosen', 'বাছাই করা হয়নি')}
                </span>
              </span>
            </li>
          ))}
        </ul>

        {/* Live Box Capacity Progress Bar */}
        {box && (
          <div className="mt-2.5 w-full">
            <div className="flex items-center justify-between text-[0.625rem] mb-1">
              <span className="inline-flex items-center gap-1 font-medium text-[#5A514D]">
                {isFull && <AlertCircle className="w-3 h-3 text-[#A63D49]" />}
                {isFull
                  ? tr('Box is full', 'বক্স ভরে গেছে')
                  : isAlmostFull
                  ? tr('Room for 1 more item', 'আর ১টি জিনিসের জায়গা আছে')
                  : tr('Space in box', 'বক্সে জায়গা')}
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  isFull ? 'text-[#A63D49]' : isAlmostFull ? 'text-[#9A6324]' : 'text-[#5A514D]'
                }`}
              >
                {num(totalItems)} / {num(maxItems)} {tr('items', 'টি')}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E5DAD0] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isFull ? 'bg-[#A63D49]' : isAlmostFull ? 'bg-[#C48B3B]' : 'bg-[#B86B77]'
                }`}
                style={{ width: `${capacityPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
