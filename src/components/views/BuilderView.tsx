'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import {
  calculateBoxCapacity,
  checkVariantBoxCompatibility,
  getSmartSuggestions,
  getUpgradeBoxes,
  type SmartSuggestionItem,
} from '@/lib/capacityEngine';
import { calculateGiftBoxPrice, findProductAndVariant } from '@/lib/format';
import type { BoxColorKey, CardDesign, GiftBoxItem, MessageCardConfig } from '@/types';
import type { BuilderStepDef } from '@/lib/builderSteps';
import { ProductCard } from '@/components/ProductCard';
import { ProductArtwork } from '@/components/VisualAsset';
import { BrandBackdrop } from '@/components/BrandBackdrop';
import { GiftBoxPreview } from '@/components/GiftBoxPreview';
import { MessageCardPreview } from '@/components/MessageCardPreview';
import { BoxOptionCard } from '@/components/builder/BoxOptionCard';
import { CapacityMonitor, CapacityProgressStrip } from '@/components/builder/CapacityMonitor';
import { SmartSuggestions } from '@/components/builder/SmartSuggestions';
import {
  BowStyleCard,
  CardDesignOption,
  RibbonColorSwatch,
  RibbonTypeCard,
  WrapPaperCard,
} from '@/components/builder/BuilderOptionCards';
import {
  BoxFullModal,
  BuilderStepNav,
  BuilderStepRail,
} from '@/components/builder/BuilderControls';
import { buildBuilderSteps, enabledFixedSteps } from '@/lib/builderSteps';
import {
  Button,
  FilterChipBar,
  IconButton,
  Input,
  PageLoader,
  PriceText,
  QuantityStepper,
  Select,
  ShowMoreBar,
  Textarea,
} from '@/components/ui';

const ITEMS_PER_PAGE = 8;

const BOX_COLOR_TABS: Array<{ key: BoxColorKey | 'all'; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'kraft', label: 'Kraft Brown' },
  { key: 'white', label: 'White' },
  { key: 'pink', label: 'Pink' },
  { key: 'black', label: 'Black' },
  { key: 'premium', label: 'Custom Premium' },
];

export function BuilderView({ initialStep }: { initialStep?: number }) {
  const {
    catalog,
    loading,
    error,
    refreshCatalog,
    builderConfig,
    setBuilderConfig,
    builderStep,
    setBuilderStep,
    toggleBoxItem,
    boxFullAlert,
    dismissBoxFullAlert,
    switchBoxWithReport,
    addCustomBoxToCart,
    resetBuilder,
    saveBoxToAccount,
    navigate,
    notify,
  } = useStore();
  const { tr, num, price, lang } = useLanguage();

  const [boxColorFilter, setBoxColorFilter] = useState<BoxColorKey | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [subFilter, setSubFilter] = useState<string>('all');
  const [compatibleOnly, setCompatibleOnly] = useState(true);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(ITEMS_PER_PAGE);
  const [ribbonColorLimit, setRibbonColorLimit] = useState(ITEMS_PER_PAGE);
  const [bowLimit, setBowLimit] = useState(ITEMS_PER_PAGE);
  const [cardLimit, setCardLimit] = useState(ITEMS_PER_PAGE);

  useEffect(() => {
    setVisibleLimit(ITEMS_PER_PAGE);
  }, [builderStep, boxColorFilter, subFilter, searchQuery, compatibleOnly]);

  const steps = useMemo(() => buildBuilderSteps(catalog, tr), [catalog, tr]);
  const totalSteps = steps.length;
  const fixedOn = enabledFixedSteps(catalog);
  const stepNumOf = (kind: 'wrap' | 'ribbon' | 'card') => steps.find((s) => s.kind === kind)?.num ?? 1;
  const messageCardStep = stepNumOf('card');

  useEffect(() => {
    if (initialStep && initialStep >= 1) {
      setBuilderStep(initialStep);
    }
  }, [initialStep, setBuilderStep]);

  // Steps come from the catalog; keep the current step inside the list once it loads.
  useEffect(() => {
    if (catalog && builderStep > totalSteps) setBuilderStep(totalSteps);
  }, [catalog, builderStep, totalSteps, setBuilderStep]);

  const activeStepDef = useMemo(
    () => steps.find((s) => s.num === builderStep) || steps[0],
    [steps, builderStep]
  );
  const isExtrasStep = activeStepDef.bucket === 'packagingExtras';

  const filteredBoxes = useMemo(() => {
    if (!catalog) return [];
    return catalog.boxes.filter(
      (b) => b.isAvailable && (boxColorFilter === 'all' || b.colorKey === boxColorFilter)
    );
  }, [catalog, boxColorFilter]);

  const availableBoxColorTabs = useMemo(() => {
    if (!catalog) return [];
    const present = new Set(catalog.boxes.filter((b) => b.isAvailable).map((b) => b.colorKey));
    const labelBn: Record<BoxColorKey | 'all', string> = {
      all: 'সব',
      kraft: 'ক্রাফট ব্রাউন',
      white: 'সাদা',
      pink: 'গোলাপি',
      black: 'কালো',
      premium: 'কাস্টম প্রিমিয়াম',
    };
    return BOX_COLOR_TABS.filter((tab) => tab.key === 'all' || present.has(tab.key)).map((tab) => ({
      key: tab.key,
      label: tr(tab.label, labelBn[tab.key]),
    }));
  }, [catalog, tr]);

  const capacitySummary = useMemo(() => {
    if (!catalog) return null;
    return calculateBoxCapacity(builderConfig, catalog);
  }, [builderConfig, catalog]);

  const selectedBox = useMemo(
    () => catalog?.boxes.find((b) => b.id === builderConfig.boxId) || null,
    [catalog, builderConfig.boxId]
  );

  const upgradeOptions = useMemo(() => {
    if (!catalog || !boxFullAlert) return [];
    return getUpgradeBoxes(
      builderConfig,
      catalog,
      boxFullAlert.pendingItem
        ? {
            productId: boxFullAlert.pendingItem.productId,
            variantId: boxFullAlert.pendingItem.variantId,
            delta: boxFullAlert.pendingItem.delta,
          }
        : null
    );
  }, [catalog, boxFullAlert, builderConfig]);

  const smartSuggestions = useMemo(() => {
    if (!catalog || !capacitySummary) return [];
    if (capacitySummary.effectivePercent < 60 || capacitySummary.remainingCapacityUnits <= 0) return [];
    return getSmartSuggestions(builderConfig, catalog, 6);
  }, [catalog, capacitySummary, builderConfig]);

  const activeCategoryProducts = useMemo(() => {
    if (!catalog || !activeStepDef.category) return [];
    return catalog.products.filter((p) => p.isAvailable && p.category === activeStepDef.category);
  }, [catalog, activeStepDef.category]);

  const subcategories = useMemo(() => {
    const set = new Set<string>();
    activeCategoryProducts.forEach((p) => {
      if (p.subcategory) set.add(p.subcategory);
    });
    return ['all', ...Array.from(set)].map((s) => ({
      key: s,
      label: s === 'all' ? tr('All', 'সব') : s,
    }));
  }, [activeCategoryProducts, tr]);

  const incompatibleHiddenCount = useMemo(() => {
    if (!selectedBox || isExtrasStep) return 0;
    return activeCategoryProducts.filter(
      (p) => !p.variants.some((v) => checkVariantBoxCompatibility(p, v, selectedBox).compatible)
    ).length;
  }, [activeCategoryProducts, selectedBox, isExtrasStep]);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeCategoryProducts.filter((p) => {
      const matchSub = subFilter === 'all' || p.subcategory === subFilter;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      const matchCompat =
        !compatibleOnly ||
        !selectedBox ||
        isExtrasStep ||
        p.variants.some((v) => checkVariantBoxCompatibility(p, v, selectedBox).compatible);
      return matchSub && matchQ && matchCompat;
    });
  }, [activeCategoryProducts, subFilter, searchQuery, compatibleOnly, selectedBox, isExtrasStep]);

  const handleGoStep = useCallback(
    (target: number) => {
      if (target > 1 && !builderConfig.boxId) {
        notify(
          tr('Pick a gift box first (Step 1).', 'আগে ধাপ ১-এ একটি গিফট বক্স বেছে নিন।'),
          'error'
        );
        setBuilderStep(1);
        return;
      }
      setBuilderStep(Math.min(totalSteps, Math.max(1, target)));
      setSearchQuery('');
      setSubFilter('all');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [builderConfig.boxId, notify, setBuilderStep, tr]
  );

  const handleSelectBox = useCallback(
    (box: GiftBoxItem, _tooSmall: boolean) => {
      if (!catalog) return;
      switchBoxWithReport(box.id);
    },
    [catalog, switchBoxWithReport]
  );

  const handleSelectPaper = useCallback(
    (id: string) => setBuilderConfig((prev) => ({ ...prev, wrappingPaperId: id })),
    [setBuilderConfig]
  );
  const handleSelectRibbonType = useCallback(
    (id: string) => setBuilderConfig((prev) => ({ ...prev, ribbonTypeId: id })),
    [setBuilderConfig]
  );
  const handleSelectRibbonColor = useCallback(
    (id: string) => setBuilderConfig((prev) => ({ ...prev, ribbonColorId: id })),
    [setBuilderConfig]
  );
  const handleSelectBow = useCallback(
    (id: string) => setBuilderConfig((prev) => ({ ...prev, bowStyleId: id })),
    [setBuilderConfig]
  );
  const handleSelectCard = useCallback(
    (card: CardDesign) =>
      setBuilderConfig((prev) => ({
        ...prev,
        messageCard: { ...prev.messageCard, designId: card.id, fontColor: card.textHex },
      })),
    [setBuilderConfig]
  );

  const handleSwitchBoxFromModal = useCallback(
    (b: GiftBoxItem) => {
      switchBoxWithReport(b.id);
      dismissBoxFullAlert();
    },
    [switchBoxWithReport, dismissBoxFullAlert]
  );

  const handleAddSuggestion = useCallback(
    (item: SmartSuggestionItem) => {
      toggleBoxItem('selectedProducts', item.product.id, item.variant.id, 1);
    },
    [toggleBoxItem]
  );

  const isStepCompleted = useCallback(
    (num: number): boolean => {
      if (!catalog) return false;
      const def = steps.find((s) => s.num === num);
      if (!def) return false;
      if (def.kind === 'box') return Boolean(builderConfig.boxId);
      if (def.kind === 'wrap') return Boolean(builderConfig.wrappingPaperId);
      if (def.kind === 'ribbon') return Boolean(builderConfig.ribbonTypeId || builderConfig.ribbonColorId || builderConfig.bowStyleId);
      if (def.kind === 'card') return builderConfig.messageCard.message.trim().length > 0;
      if (!def.category) return false;
      const bucket = def.bucket === 'packagingExtras' ? builderConfig.packagingExtras : builderConfig.selectedProducts;
      return bucket.some((sel) => {
        const prod = catalog.products.find((p) => p.id === sel.productId);
        return prod?.category === def.category;
      });
    },
    [catalog, builderConfig, steps]
  );

  const updateMessageCard = useCallback(
    (patch: Partial<MessageCardConfig>) => {
      setBuilderConfig((prev) => ({
        ...prev,
        messageCard: { ...prev.messageCard, ...patch },
      }));
    },
    [setBuilderConfig]
  );

  if (loading || (!catalog && !error)) {
    return (
      <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <PageLoader label={tr('Opening the gift box builder…', 'গিফট বক্স বিল্ডার খোলা হচ্ছে…')} />
      </div>
    );
  }

  if (!catalog || !capacitySummary) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="bg-white border border-[#E7DDD5] rounded-2xl p-8 space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[#231F20]">
            {tr('We couldn’t load the gift box builder', 'গিফট বক্স বিল্ডার লোড করা যায়নি')}
          </h1>
          <p className="text-sm text-[#6F6561]">
            {error
              ? tr(error, 'এই মুহূর্তে তথ্য লোড করা যাচ্ছে না। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।')
              : tr(
                'Something went wrong while loading. Please try again.',
                'লোড করার সময় একটু সমস্যা হয়েছে। আবার চেষ্টা করুন।'
              )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                resetBuilder();
                refreshCatalog();
              }}
            >
              {tr('Start Over & Try Again', 'নতুন করে আবার চেষ্টা করুন')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const breakdown = calculateGiftBoxPrice(builderConfig, catalog);
  const selectedPaper = catalog.wrappingPapers.find((w) => w.id === builderConfig.wrappingPaperId) || null;
  const selectedRibbonType = catalog.ribbonTypes.find((r) => r.id === builderConfig.ribbonTypeId) || null;
  const selectedRibbonColor = catalog.ribbonColors.find((c) => c.id === builderConfig.ribbonColorId) || null;
  const selectedCard = catalog.cardDesigns.find((c) => c.id === builderConfig.messageCard.designId) || null;

  const getQtyInBox = (bucket: 'selectedProducts' | 'packagingExtras', productId: string, variantId: string) =>
    builderConfig[bucket].find((i) => i.productId === productId && i.variantId === variantId)?.quantity ?? 0;

  const hasBoxItems = builderConfig.selectedProducts.length > 0 || builderConfig.packagingExtras.length > 0;
  // Empties the box but keeps the box, paper, ribbon and card the customer already chose.
  const clearBoxItems = () =>
    setBuilderConfig((prev) => ({ ...prev, selectedProducts: [], packagingExtras: [] }));

  const handleAddToBagAndCheckout = () => {
    if (!builderConfig.boxId) {
      notify(
        tr('Pick a gift box first (Step 1).', 'আগে ধাপ ১-এ একটি গিফট বক্স বেছে নিন।'),
        'error'
      );
      setBuilderStep(1);
      return;
    }
    addCustomBoxToCart(builderConfig);
    navigate('cart');
  };

  const handleOrderNow = () => {
    if (!builderConfig.boxId) {
      notify(
        tr('Pick a gift box first (Step 1).', 'আগে ধাপ ১-এ একটি গিফট বক্স বেছে নিন।'),
        'error'
      );
      setBuilderStep(1);
      return;
    }
    addCustomBoxToCart(builderConfig);
    setMobileSummaryOpen(false);
    navigate('checkout');
  };

  const renderSummaryBody = (withFooter = true) => (
    <div className="space-y-4">
      <GiftBoxPreview config={builderConfig} catalog={catalog} compact />

      <CapacityMonitor
        summary={capacitySummary}
        onSwitchBox={() => {
          setMobileSummaryOpen(false);
          handleGoStep(1);
        }}
      />

      {capacitySummary.incompatibleItems.length > 0 && (
        <div className="rounded-xl border border-[#EBB8BF] bg-[#FDF4F5] p-3 text-[0.6875rem] text-[#8B1A29] space-y-1">
          <p className="font-semibold flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {tr('Some items don’t fit this box', 'কিছু জিনিস এই বক্সে আঁটছে না')}
          </p>
          {capacitySummary.incompatibleItems.map((it) => (
            <p key={`${it.bucket}-${it.product.id}-${it.variant.id}`} className="leading-snug">
              • <strong>{it.product.name}</strong> ({it.variant.label}) — {it.fitReason || tr('Too big for this box', 'এই বক্সের জন্য বড়')}
            </p>
          ))}
        </div>
      )}

      <div className="space-y-2.5 text-sm">
        <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#EFE7DF]">
          <div>
            <p className="font-medium text-[#231F20]">
              {selectedBox ? selectedBox.colorName : tr('Gift Box (required)', 'গিফট বক্স (আবশ্যক)')}
            </p>
            <p className="text-xs text-[#6F6561]">
              {selectedBox ? selectedBox.dimensions : tr('Pick one in Step 1', 'ধাপ ১-এ বেছে নিন')}
            </p>
          </div>
          {selectedBox ? (
            <PriceText amount={breakdown.boxPrice} size="sm" />
          ) : (
            <span className="text-sm text-[#8A7E79]">—</span>
          )}
        </div>

        {fixedOn.wrap && (
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[#231F20]">
              {selectedPaper ? selectedPaper.name : tr('Wrapping Paper', 'র‍্যাপিং পেপার')}
            </p>
            {!selectedPaper && (
              <button
                type="button"
                onClick={() => handleGoStep(stepNumOf('wrap'))}
                className="text-xs text-[#B86B77] underline cursor-pointer"
              >
                {tr('Choose paper', 'পেপার বেছে নিন')}
              </button>
            )}
          </div>
          {selectedPaper ? (
            <PriceText
              amount={breakdown.wrappingPrice}
              size="sm"
              freeLabel={tr('Free', 'ফ্রি')}
              className="font-normal text-[#5A514D]"
            />
          ) : (
            <span className="text-sm text-[#8A7E79]">—</span>
          )}
        </div>
        )}

        {fixedOn.ribbon && (
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[#231F20]">
              {selectedRibbonType ? selectedRibbonType.name : tr('Ribbon & Bow', 'রিবন ও বো')}
            </p>
            {selectedRibbonColor || builderConfig.bowStyleId ? (
              <p className="text-xs text-[#6F6561]">
                {[
                  selectedRibbonColor?.name,
                  catalog.bowStyles.find((b) => b.id === builderConfig.bowStyleId)?.name,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            ) : !selectedRibbonType ? (
              <button
                type="button"
                onClick={() => handleGoStep(stepNumOf('ribbon'))}
                className="text-xs text-[#B86B77] underline cursor-pointer"
              >
                {tr('Choose ribbon', 'রিবন বেছে নিন')}
              </button>
            ) : null}
          </div>
          {selectedRibbonType || builderConfig.bowStyleId ? (
            <PriceText
              amount={breakdown.ribbonPrice + breakdown.bowPrice}
              size="sm"
              className="font-normal text-[#5A514D]"
            />
          ) : (
            <span className="text-sm text-[#8A7E79]">—</span>
          )}
        </div>
        )}

        {builderConfig.selectedProducts.length > 0 && (
          <div className="pt-2 border-t border-[#EFE7DF] space-y-2">
            <p className="text-xs font-semibold text-[#6F6561]">
              {tr('Your Gifts', 'আপনার উপহার')} ({num(breakdown.itemCount)})
            </p>
            <ul className="space-y-2 max-h-48 overflow-y-auto scroll-subtle pr-1">
              {builderConfig.selectedProducts.map((sel) => {
                const { product, variant } = findProductAndVariant(
                  catalog.products,
                  sel.productId,
                  sel.variantId
                );
                if (!product || !variant) return null;
                return (
                  <li
                    key={`${sel.productId}-${sel.variantId}`}
                    className="flex items-start justify-between gap-2.5 text-xs"
                  >
                    <span className="w-10 h-10 shrink-0 rounded-xl overflow-hidden bg-white border border-[#F0E6E1]">
                      <ProductArtwork product={product} fit="contain" className="w-full h-full" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#231F20] truncate">{product.name}</p>
                      <p className="text-[#6F6561] truncate">{variant.label}</p>
                      <div className="mt-1 inline-flex items-center gap-1.5">
                        <QuantityStepper
                          value={sel.quantity}
                          onDecrement={() =>
                            toggleBoxItem('selectedProducts', sel.productId, sel.variantId, -1)
                          }
                          onIncrement={() =>
                            toggleBoxItem('selectedProducts', sel.productId, sel.variantId, 1)
                          }
                          size="xs"
                          label={product.name}
                        />
                        <IconButton
                          label={tr(`Remove ${product.name}`, `${product.name} সরান`)}
                          tone="danger"
                          size="xs"
                          onClick={() =>
                            toggleBoxItem('selectedProducts', sel.productId, sel.variantId, -sel.quantity)
                          }
                          className="ml-1"
                        >
                          <Trash2 className="w-3 h-3" />
                        </IconButton>
                      </div>
                    </div>
                    <PriceText amount={variant.price * sel.quantity} size="xs" />
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {fixedOn.card && (
        <div className="flex items-start justify-between gap-2 pt-2 border-t border-[#EFE7DF]">
          <div>
            <p className="text-[#231F20]">
              {selectedCard ? selectedCard.name : tr('Message Card', 'মেসেজ কার্ড')}
            </p>
            {selectedCard ? (
              <p className="text-xs text-[#6F6561]">
                {builderConfig.messageCard.message.trim()
                  ? `"${builderConfig.messageCard.message.trim().slice(0, 28)}${
                      builderConfig.messageCard.message.trim().length > 28 ? '…' : ''
                    }"`
                  : tr('No message written yet', 'এখনো কোনো মেসেজ লেখা হয়নি')}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => handleGoStep(messageCardStep)}
                className="text-xs text-[#B86B77] underline cursor-pointer"
              >
                {tr('Choose card', 'কার্ড বেছে নিন')}
              </button>
            )}
          </div>
          {selectedCard ? (
            <PriceText
              amount={breakdown.cardPrice}
              size="sm"
              freeLabel={tr('Free', 'ফ্রি')}
              className="font-normal text-[#5A514D]"
            />
          ) : (
            <span className="text-sm text-[#8A7E79]">—</span>
          )}
        </div>
        )}

        {builderConfig.packagingExtras.length > 0 && (
          <div className="pt-2 border-t border-[#EFE7DF] space-y-1.5">
            <p className="text-xs font-semibold text-[#6F6561]">
              {tr('Packaging Extras', 'প্যাকেজিং এক্সট্রা')} ({num(breakdown.packagingCount)})
            </p>
            {builderConfig.packagingExtras.map((sel) => {
              const { product, variant } = findProductAndVariant(
                catalog.products,
                sel.productId,
                sel.variantId
              );
              if (!product || !variant) return null;
              return (
                <div
                  key={`pkg-${sel.productId}-${sel.variantId}`}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate text-[#231F20]">
                    {product.name} ×{num(sel.quantity)}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <PriceText amount={variant.price * sel.quantity} size="xs" className="font-normal text-[#5A514D]" />
                    <button
                      type="button"
                      onClick={() =>
                        toggleBoxItem('packagingExtras', sel.productId, sel.variantId, -sel.quantity)
                      }
                      aria-label={tr(`Remove ${product.name}`, `${product.name} সরান`)}
                      className="text-[#9E3D47] hover:opacity-70 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {withFooter && renderSummaryFooter()}
    </div>
  );

  const renderSummaryFooter = () => (
    <div className="space-y-3">
      <div className="pt-3 border-t border-[#D9CCC1] space-y-1">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-medium text-[#5A514D]">
            {tr('Box Total', 'বক্সের মোট দাম')}
          </span>
          <PriceText amount={breakdown.subtotal} size="2xl" className="font-display" />
        </div>
        <p className="text-[0.6875rem] text-[#6F6561]">
          {tr(
            `Delivery: inside Dhaka ${price(catalog.delivery.insideDhakaCharge)}, outside Dhaka ${price(catalog.delivery.outsideDhakaCharge)}. Added at checkout.`,
            `ডেলিভারি চার্জ: ঢাকার ভেতরে ${price(catalog.delivery.insideDhakaCharge)}, ঢাকার বাইরে ${price(catalog.delivery.outsideDhakaCharge)}। চেকআউটে যোগ হবে।`
          )}
        </p>
      </div>

      <div className="space-y-2 pt-1">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={handleAddToBagAndCheckout}
          disabled={!builderConfig.boxId}
          leftIcon={<ShoppingBag className="w-4 h-4" />}
          rightIcon={<ArrowRight className="w-4 h-4" />}
          className="rounded-2xl shadow-[0_14px_28px_-16px_rgba(184,107,119,0.95)]"
        >
          {tr('Add Gift Box to Bag', 'গিফট বক্স ব্যাগে যোগ করুন')}
        </Button>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => saveBoxToAccount(builderConfig)}
            leftIcon={<Bookmark className="w-3.5 h-3.5" />}
          >
            {tr('Save Box', 'বক্স সেভ করুন')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={resetBuilder}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            className="text-[#6F6561] hover:text-[#231F20]"
          >
            {tr('Start Over', 'আবার শুরু করুন')}
          </Button>
        </div>
      </div>
    </div>
  );

  const heading = stepHeading(activeStepDef, tr, lang === 'bn');

  return (
    <div className="relative isolate">
      <BrandBackdrop />

    <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-28 lg:pb-12">
      {/* Page header */}
      <div className="mb-5 lg:mb-7">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/80 border border-[#EBD3D7] pl-1 pr-3 py-1 text-xs xl:text-sm font-medium text-[#7A6A65] tabular-nums shadow-[0_6px_18px_-14px_rgba(184,107,119,0.8)]">
          <span className="px-2 py-0.5 rounded-full bg-[#B86B77] text-white font-semibold">
            {tr(`Step ${builderStep} of ${totalSteps}`, `ধাপ ${num(builderStep)} / ${num(totalSteps)}`)}
          </span>
          <span className="hidden min-[380px]:inline">{tr('Build Your Gift Box', 'নিজের মতো গিফট বক্স সাজান')}</span>
        </p>
        <h1 className="mt-3 font-display text-[1.625rem] min-[400px]:text-3xl sm:text-4xl xl:text-[2.75rem] font-semibold text-[#231F20] text-balance leading-[1.1]">
          {heading.before}
          <span className="text-[#B86B77]">{heading.accent}</span>
          {heading.after}
        </h1>
        <p className="mt-2 text-sm xl:text-base text-[#6F6561] max-w-2xl">{heading.sub}</p>
      </div>

      {/* Main 3-Column Builder Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 xl:gap-6 items-start">
        <BuilderStepRail
          steps={steps}
          activeStep={builderStep}
          hasBox={Boolean(builderConfig.boxId)}
          isCompleted={isStepCompleted}
          onGoStep={handleGoStep}
          specialStep={fixedOn.card ? messageCardStep : undefined}
          specialDone={builderConfig.messageCard.message.trim().length > 0}
        />

        {/* CENTER: Step Content */}
        <section className="lg:col-span-5 xl:col-span-7 min-w-0 bg-white/90 backdrop-blur-sm border border-[#EBDDD8] rounded-3xl p-3.5 sm:p-5 xl:p-6 shadow-[0_24px_50px_-36px_rgba(184,107,119,0.55)]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={builderStep}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {/* BOX STEP */}
              {activeStepDef.kind === 'box' && (
                <div>
                  <div className="mb-5">
                    <FilterChipBar
                      items={availableBoxColorTabs}
                      activeKey={boxColorFilter}
                      onSelect={(k) => setBoxColorFilter(k as BoxColorKey | 'all')}
                    />
                  </div>
                  {filteredBoxes.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-[#D9CCC1] bg-white p-10 text-center">
                      <p className="font-medium text-[#231F20]">
                        {tr('No gift boxes are available right now.', 'এই মুহূর্তে কোনো গিফট বক্স নেই।')}
                      </p>
                      <p className="mt-1 text-sm text-[#6F6561]">
                        {tr('Please check back later, or have a look at our ready-made boxes.', 'একটু পরে আবার দেখুন, অথবা আমাদের রেডি-মেড বক্সগুলো দেখে নিন।')}
                      </p>
                      <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate('ready-made')}>
                        {tr('See Ready-Made Boxes', 'রেডি-মেড বক্স দেখুন')}
                      </Button>
                    </div>
                  )}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4">
                    {filteredBoxes.slice(0, visibleLimit).map((box) => {
                      const testSummary = calculateBoxCapacity({ ...builderConfig, boxId: box.id }, catalog);
                      const hasConflict =
                        builderConfig.selectedProducts.length > 0 &&
                        (testSummary.incompatibleItems.length > 0 ||
                          testSummary.usedCapacityUnits > testSummary.maxCapacityUnits ||
                          testSummary.usedWeightGrams > testSummary.maxWeightGrams);
                      const reason =
                        testSummary.incompatibleItems.length > 0
                          ? tr(
                              `${testSummary.incompatibleItems.length} of your item${
                                testSummary.incompatibleItems.length === 1 ? '' : 's'
                              } won't fit`,
                              `আপনার ${num(testSummary.incompatibleItems.length)}টি জিনিস আঁটবে না`
                            )
                          : testSummary.usedCapacityUnits > testSummary.maxCapacityUnits
                          ? tr(
                              `Holds only ${testSummary.maxCapacityUnits} units`,
                              `মাত্র ${num(testSummary.maxCapacityUnits)} ইউনিট জায়গা`
                            )
                          : testSummary.usedWeightGrams > testSummary.maxWeightGrams
                          ? tr(
                              `Over its ${testSummary.boxSpecs?.maxWeightKg} kg limit`,
                              `${num(testSummary.boxSpecs?.maxWeightKg ?? '')} কেজির সীমা পার হবে`
                            )
                          : undefined;
                      return (
                        <BoxOptionCard
                          key={box.id}
                          box={box}
                          selected={builderConfig.boxId === box.id}
                          tooSmall={hasConflict}
                          tooSmallReason={reason}
                          onSelect={handleSelectBox}
                        />
                      );
                    })}
                  </div>
                  <ShowMoreBar
                    shownCount={visibleLimit}
                    totalCount={filteredBoxes.length}
                    pageSize={ITEMS_PER_PAGE}
                    itemLabel={tr('boxes', 'বক্স')}
                    allLabel={`${tr('All Boxes', 'সব বক্স')} (${num(filteredBoxes.length)})`}
                    onShowMore={() => setVisibleLimit((prev) => prev + ITEMS_PER_PAGE)}
                    onShowAll={() => setVisibleLimit(filteredBoxes.length)}
                    onShowLess={() => setVisibleLimit(ITEMS_PER_PAGE)}
                  />
                </div>
              )}

              {/* WRAPPING PAPER STEP */}
              {activeStepDef.kind === 'wrap' && (
                <div>
                  <div className="lg:hidden mb-5">
                    <GiftBoxPreview config={builderConfig} catalog={catalog} compact />
                  </div>
                  {(() => {
                    const activePapers = catalog.wrappingPapers.filter((w) => w.isActive);
                    return (
                      <>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                          {activePapers.slice(0, visibleLimit).map((paper) => (
                            <WrapPaperCard
                              key={paper.id}
                              paper={paper}
                              selected={builderConfig.wrappingPaperId === paper.id}
                              onSelect={handleSelectPaper}
                            />
                          ))}
                        </div>
                        <ShowMoreBar
                          shownCount={visibleLimit}
                          totalCount={activePapers.length}
                          pageSize={ITEMS_PER_PAGE}
                          itemLabel={tr('papers', 'পেপার')}
                          allLabel={`${tr('All Papers', 'সব পেপার')} (${num(activePapers.length)})`}
                          onShowMore={() => setVisibleLimit((prev) => prev + ITEMS_PER_PAGE)}
                          onShowAll={() => setVisibleLimit(activePapers.length)}
                          onShowLess={() => setVisibleLimit(ITEMS_PER_PAGE)}
                        />
                      </>
                    );
                  })()}
                </div>
              )}

              {/* RIBBON & BOW STEP */}
              {activeStepDef.kind === 'ribbon' && (() => {
                // Only the parts the shop has stocked in admin are shown; an empty part is hidden.
                const hasRibbons = catalog.ribbonTypes.some((r) => r.isAvailable);
                const hasColors = catalog.ribbonColors.some((c) => c.isAvailable);
                const hasBows = catalog.bowStyles.some((b) => b.isAvailable);
                if (!hasRibbons && !hasColors && !hasBows) {
                  return (
                    <div className="rounded-2xl border border-dashed border-[#E7DDD5] bg-white px-5 py-8 text-center">
                      <p className="text-sm font-medium text-[#231F20]">
                        {tr('No ribbons or bows are available right now.', 'এই মুহূর্তে কোনো রিবন বা বো নেই।')}
                      </p>
                      <p className="mt-1 text-xs xl:text-sm text-[#6F6561]">
                        {tr('This step is optional. Tap Next to continue.', 'এই ধাপটা ঐচ্ছিক। Next চেপে এগিয়ে যান।')}
                      </p>
                    </div>
                  );
                }
                let n = 0;
                const no = () => num(++n);
                return (
                <div className="space-y-8">
                  {hasRibbons && (
                  <div>
                    <h2 className="font-display text-xl xl:text-2xl font-semibold text-[#231F20] mb-1">
                      {tr(`${no()}. Ribbon Type`, `${num(n)}. রিবনের ধরন`)}
                    </h2>
                    <p className="text-xs xl:text-sm text-[#6F6561] mb-4">
                      {tr('Choose the kind of ribbon for your box.', 'আপনার বক্সের জন্য রিবনের ধরন বেছে নিন।')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {catalog.ribbonTypes
                        .filter((r) => r.isAvailable)
                        .map((rt) => (
                          <RibbonTypeCard
                            key={rt.id}
                            ribbon={rt}
                            selected={builderConfig.ribbonTypeId === rt.id}
                            onSelect={handleSelectRibbonType}
                          />
                        ))}
                    </div>
                  </div>
                  )}

                  {hasColors && (
                  <div>
                    <h2 className="font-display text-xl xl:text-2xl font-semibold text-[#231F20] mb-1">
                      {tr(`${no()}. Ribbon Color`, `${num(n)}. রিবনের রঙ`)}
                    </h2>
                    <p className="text-xs xl:text-sm text-[#6F6561] mb-4">
                      {tr('Selected:', 'বাছাই করা:')}{' '}
                      <span className="font-medium text-[#231F20]">
                        {selectedRibbonColor?.name || tr('None yet', 'এখনো বাছাই করা হয়নি')}
                      </span>
                    </p>
                    {(() => {
                      const availableColors = catalog.ribbonColors.filter((c) => c.isAvailable);
                      return (
                        <>
                          <div className="grid grid-cols-2 min-[380px]:grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-3">
                            {availableColors.slice(0, ribbonColorLimit).map((col) => (
                              <RibbonColorSwatch
                                key={col.id}
                                color={col}
                                selected={builderConfig.ribbonColorId === col.id}
                                onSelect={handleSelectRibbonColor}
                              />
                            ))}
                          </div>
                          <ShowMoreBar
                            shownCount={ribbonColorLimit}
                            totalCount={availableColors.length}
                            pageSize={ITEMS_PER_PAGE}
                            itemLabel={tr('colors', 'রঙ')}
                            allLabel={`${tr('All Colors', 'সব রঙ')} (${num(availableColors.length)})`}
                            onShowMore={() => setRibbonColorLimit((prev) => prev + ITEMS_PER_PAGE)}
                            onShowAll={() => setRibbonColorLimit(availableColors.length)}
                            onShowLess={() => setRibbonColorLimit(ITEMS_PER_PAGE)}
                          />
                        </>
                      );
                    })()}
                  </div>
                  )}

                  {hasBows && (
                  <div>
                    <h2 className="font-display text-xl xl:text-2xl font-semibold text-[#231F20] mb-1">
                      {tr(`${no()}. Bow Style`, `${num(n)}. বো-এর ধরন`)}
                    </h2>
                    {hasColors && (
                    <p className="text-xs text-[#6F6561] mb-4 flex items-center gap-1.5">
                      <span>{tr('Ribbon color:', 'রিবনের রঙ:')}</span>
                      {selectedRibbonColor ? (
                        <>
                          <span
                            className="inline-block w-3 h-3 rounded-full border border-black/15"
                            style={{ backgroundColor: selectedRibbonColor.hex }}
                          />
                          <span className="font-medium text-[#231F20]">
                            {selectedRibbonColor.name}
                          </span>
                        </>
                      ) : (
                        <span className="font-medium text-[#231F20]">
                          {tr('None yet', 'এখনো বাছাই করা হয়নি')}
                        </span>
                      )}
                    </p>
                    )}
                    {(() => {
                      const availableBows = catalog.bowStyles.filter((b) => b.isAvailable);
                      return (
                        <>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                            {availableBows.slice(0, bowLimit).map((bow) => (
                              <BowStyleCard
                                key={bow.id}
                                bow={bow}
                                selected={builderConfig.bowStyleId === bow.id}
                                selectedRibbonColor={selectedRibbonColor}
                                onSelect={handleSelectBow}
                              />
                            ))}
                          </div>
                          <ShowMoreBar
                            shownCount={bowLimit}
                            totalCount={availableBows.length}
                            pageSize={ITEMS_PER_PAGE}
                            itemLabel={tr('bow styles', 'বো')}
                            allLabel={`${tr('All Bows', 'সব বো')} (${num(availableBows.length)})`}
                            onShowMore={() => setBowLimit((prev) => prev + ITEMS_PER_PAGE)}
                            onShowAll={() => setBowLimit(availableBows.length)}
                            onShowLess={() => setBowLimit(ITEMS_PER_PAGE)}
                          />
                        </>
                      );
                    })()}
                  </div>
                  )}
                </div>
                );
              })()}

              {/* CATEGORY PRODUCT STEPS (from admin categories) */}
              {activeStepDef.category && (
                <div>
                  {selectedBox && (
                    <div className="mb-4">
                      <CapacityMonitor
                        summary={capacitySummary}
                        compact
                        onSwitchBox={() => handleGoStep(1)}
                      />
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-[#A08F89] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={tr(
                          `Search ${activeStepDef.label.toLowerCase()}…`,
                          `${activeStepDef.label} খুঁজুন…`
                        )}
                        className="pl-10 py-2.5 rounded-full bg-[#FBF7F5] border-[#EDE2DC]"
                      />
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      {selectedBox && !isExtrasStep && incompatibleHiddenCount > 0 && (
                        <label className="inline-flex items-center gap-1.5 text-xs text-[#5A514D] cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={compatibleOnly}
                            onChange={(e) => setCompatibleOnly(e.target.checked)}
                            className="accent-[#B86B77]"
                          />
                          {tr('Fits my box', 'আমার বক্সে আঁটবে')} ({num(activeCategoryProducts.length - incompatibleHiddenCount)})
                        </label>
                      )}
                      <span className="px-2.5 py-1 rounded-full bg-[#F7ECEE] text-xs font-medium text-[#9F5561] tabular-nums whitespace-nowrap">
                        {num(visibleProducts.length)} {tr('items', 'টি পণ্য')}
                      </span>
                    </div>
                  </div>

                  {subcategories.length > 2 && (
                    <div className="mb-5">
                      <FilterChipBar
                        items={subcategories}
                        activeKey={subFilter}
                        onSelect={setSubFilter}
                      />
                    </div>
                  )}

                  {visibleProducts.length === 0 ? (
                    <div className="rounded-xl border border-[#E7DDD5] bg-white p-10 text-center text-sm text-[#6F6561] space-y-2">
                      <p>{tr('Nothing here matches your search and box.', 'আপনার খোঁজ আর বক্সের সাথে মেলে এমন কিছু পাওয়া যায়নি।')}</p>
                      {compatibleOnly && incompatibleHiddenCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setCompatibleOnly(false)}
                          className="text-xs font-semibold text-[#B86B77] underline cursor-pointer"
                        >
                          {tr(
                            `Show ${incompatibleHiddenCount} more item${incompatibleHiddenCount === 1 ? '' : 's'} that need a bigger box`,
                            `বড় বক্স লাগে এমন আরও ${num(incompatibleHiddenCount)}টি পণ্য দেখুন`
                          )}
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3.5">
                        {visibleProducts.slice(0, visibleLimit).map((product) => {
                          const bucket = isExtrasStep ? 'packagingExtras' : 'selectedProducts';
                          return (
                            <ProductCard
                              key={product.id}
                              product={product}
                              mode="builder"
                              selectedBox={selectedBox}
                              getQtyInBox={(pid, vid) => getQtyInBox(bucket, pid, vid)}
                              onAdjustBox={(pid, vid, delta) => toggleBoxItem(bucket, pid, vid, delta)}
                            />
                          );
                        })}
                      </div>
                      <ShowMoreBar
                        shownCount={visibleLimit}
                        totalCount={visibleProducts.length}
                        pageSize={ITEMS_PER_PAGE}
                        itemLabel={tr('products', 'পণ্য')}
                        allLabel={`${tr('All Products', 'সব পণ্য')} (${num(visibleProducts.length)})`}
                        onShowMore={() => setVisibleLimit((prev) => prev + ITEMS_PER_PAGE)}
                        onShowAll={() => setVisibleLimit(visibleProducts.length)}
                        onShowLess={() => setVisibleLimit(ITEMS_PER_PAGE)}
                      />
                    </>
                  )}

                  {!isExtrasStep && smartSuggestions.length > 0 && (
                    <SmartSuggestions
                      suggestions={smartSuggestions}
                      remainingUnits={capacitySummary.remainingCapacityUnits}
                      remainingWeightGrams={capacitySummary.remainingWeightGrams}
                      onAddSuggestion={handleAddSuggestion}
                    />
                  )}
                </div>
              )}

              {/* MESSAGE CARD STEP */}
              {activeStepDef.kind === 'card' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl xl:text-2xl font-semibold text-[#231F20] mb-1">
                      {tr('Card Design', 'কার্ডের ডিজাইন')}
                    </h2>
                    <p className="text-xs xl:text-sm text-[#6F6561] mb-4">
                      {tr(
                        catalog.settings.basicCardPrice > 0
                          ? 'Each card shows its price below.'
                          : 'Basic cards are free. Other cards show their price below.',
                        catalog.settings.basicCardPrice > 0
                          ? 'প্রতিটি কার্ডের দাম নিচে দেওয়া আছে।'
                          : 'বেসিক কার্ড ফ্রি। অন্য কার্ডগুলোর দাম নিচে দেওয়া আছে।'
                      )}
                    </p>
                    {(() => {
                      const activeCards = catalog.cardDesigns.filter((c) => c.isActive);
                      return (
                        <>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {activeCards.slice(0, cardLimit).map((card) => {
                              const displayPrice =
                                card.tier === 'basic'
                                  ? catalog.settings.basicCardPrice
                                  : card.price || catalog.settings.premiumCardPrice;
                              return (
                                <CardDesignOption
                                  key={card.id}
                                  card={card}
                                  displayPrice={displayPrice}
                                  selected={builderConfig.messageCard.designId === card.id}
                                  onSelect={handleSelectCard}
                                />
                              );
                            })}
                          </div>
                          <ShowMoreBar
                            shownCount={cardLimit}
                            totalCount={activeCards.length}
                            pageSize={ITEMS_PER_PAGE}
                            itemLabel={tr('card designs', 'কার্ড ডিজাইন')}
                            allLabel={`${tr('All Designs', 'সব ডিজাইন')} (${num(activeCards.length)})`}
                            onShowMore={() => setCardLimit((prev) => prev + ITEMS_PER_PAGE)}
                            onShowAll={() => setCardLimit(activeCards.length)}
                            onShowLess={() => setCardLimit(ITEMS_PER_PAGE)}
                          />
                        </>
                      );
                    })()}
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                    <div className="bg-white border border-[#E7DDD5] rounded-xl p-5 space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[#5A514D] mb-1">
                            {tr('To', 'প্রতি')}
                          </label>
                          <Input
                            type="text"
                            value={builderConfig.messageCard.toName}
                            onChange={(e) => updateMessageCard({ toName: e.target.value })}
                            placeholder={tr('Recipient name', 'প্রাপকের নাম')}
                            className="py-2"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#5A514D] mb-1">
                            {tr('From', 'ইতি')}
                          </label>
                          <Input
                            type="text"
                            value={builderConfig.messageCard.fromName}
                            onChange={(e) => updateMessageCard({ fromName: e.target.value })}
                            placeholder={tr('Your name', 'আপনার নাম')}
                            className="py-2"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#5A514D] mb-1">
                          {tr('Your Message', 'আপনার মেসেজ')}
                        </label>
                        <Textarea
                          rows={4}
                          maxLength={320}
                          value={builderConfig.messageCard.message}
                          onChange={(e) => updateMessageCard({ message: e.target.value })}
                          placeholder={tr(
                            'Write a few words for the person receiving this gift…',
                            'যাঁকে উপহার দিচ্ছেন, তাঁর জন্য কিছু লিখুন…'
                          )}
                          className="resize-none"
                        />
                        <p className="text-[0.6875rem] text-[#6F6561] text-right mt-1 tabular-nums">
                          {num(builderConfig.messageCard.message.length)} / {num(320)}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2.5 sm:gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[#5A514D] mb-1">
                            {tr('Font', 'ফন্ট')}
                          </label>
                          <Select
                            value={builderConfig.messageCard.fontFamily}
                            onChange={(e) =>
                              updateMessageCard({
                                fontFamily: e.target.value as MessageCardConfig['fontFamily'],
                              })
                            }
                            className="bg-[#FAF6F2] px-2 py-2 text-xs"
                          >
                            <option value="sans">{tr('Regular', 'সাধারণ')}</option>
                            <option value="serif">{tr('Medium', 'মাঝারি')}</option>
                            <option value="script">{tr('Classic', 'ক্লাসিক')}</option>
                          </Select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#5A514D] mb-1">
                            {tr('Size', 'সাইজ')}
                          </label>
                          <Select
                            value={builderConfig.messageCard.fontSize}
                            onChange={(e) =>
                              updateMessageCard({
                                fontSize: e.target.value as MessageCardConfig['fontSize'],
                              })
                            }
                            className="bg-[#FAF6F2] px-2 py-2 text-xs"
                          >
                            <option value="sm">{tr('Small', 'ছোট')}</option>
                            <option value="md">{tr('Medium', 'মাঝারি')}</option>
                            <option value="lg">{tr('Large', 'বড়')}</option>
                          </Select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#5A514D] mb-1">
                            {tr('Align', 'লেখার অবস্থান')}
                          </label>
                          <Select
                            value={builderConfig.messageCard.alignment}
                            onChange={(e) =>
                              updateMessageCard({
                                alignment: e.target.value as MessageCardConfig['alignment'],
                              })
                            }
                            className="bg-[#FAF6F2] px-2 py-2 text-xs"
                          >
                            <option value="left">{tr('Left', 'বামে')}</option>
                            <option value="center">{tr('Center', 'মাঝে')}</option>
                            <option value="right">{tr('Right', 'ডানে')}</option>
                          </Select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#5A514D] mb-2">
                          {tr('Text Color', 'লেখার রঙ')}
                        </label>
                        <div className="flex items-center gap-2">
                          {['#231F20', '#5B202D', '#8B5A3C', '#24362C', '#C9A255', '#F9F3EE'].map(
                            (hex) => (
                              <button
                                key={hex}
                                type="button"
                                onClick={() => updateMessageCard({ fontColor: hex })}
                                aria-label={tr(`Text color ${hex}`, `লেখার রঙ ${hex}`)}
                                className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                                  builderConfig.messageCard.fontColor === hex
                                    ? 'scale-110 ring-2 ring-[#B86B77] ring-offset-1'
                                    : 'border-black/20'
                                }`}
                                style={{ backgroundColor: hex }}
                              />
                            )
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-[#6F6561] mb-2">{tr('Card Preview', 'কার্ডের প্রিভিউ')}</p>
                      <MessageCardPreview
                        design={selectedCard || undefined}
                        config={builderConfig.messageCard}
                      />
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <BuilderStepNav
            steps={steps}
            step={builderStep}
            onPrev={() => handleGoStep(builderStep - 1)}
            onNext={() => handleGoStep(builderStep + 1)}
            onFinish={handleAddToBagAndCheckout}
          />
        </section>

        {/* RIGHT: Sticky Live Order Summary */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24 self-start">
          <div className="flex flex-col bg-white/95 backdrop-blur-sm border border-[#EBDDD8] rounded-3xl shadow-[0_24px_50px_-34px_rgba(184,107,119,0.6)] max-h-[calc(100dvh-8rem)] overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-4 xl:px-5 pt-4 pb-3 shrink-0">
              <h2 className="font-display text-lg xl:text-xl font-semibold text-[#231F20]">
                {tr('Your Gift Box', 'আপনার গিফট বক্স')}
              </h2>
              {hasBoxItems && (
                <button
                  type="button"
                  onClick={clearBoxItems}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#8E817A] hover:text-[#9E3D47] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {tr('Clear all', 'সব সরান')}
                </button>
              )}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto scroll-subtle px-4 xl:px-5 pb-4">
              {renderSummaryBody(false)}
            </div>
            <div className="shrink-0 px-4 xl:px-5 pb-4 bg-white shadow-[0_-10px_18px_-14px_rgba(35,31,32,0.25)]">
              {renderSummaryFooter()}
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Floating Summary Bar */}
      {mobileSummaryOpen && (
        <div
          onClick={() => setMobileSummaryOpen(false)}
          className="lg:hidden fixed inset-0 z-30 bg-black/35 backdrop-blur-[1px]"
          aria-hidden="true"
        />
      )}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E7DDD5] shadow-[0_-6px_24px_rgba(35,31,32,0.1)] pb-safe rounded-t-2xl overflow-hidden">
        {!mobileSummaryOpen && selectedBox && <CapacityProgressStrip summary={capacitySummary} />}
        {mobileSummaryOpen && (
          <div className="max-h-[68vh] overflow-y-auto p-4 border-b border-[#E7DDD5] bg-[#FCF9F6] rounded-t-2xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg xl:text-xl font-semibold text-[#231F20]">
                {tr('Your Gift Box', 'আপনার গিফট বক্স')}
              </h2>
              <IconButton
                label={tr('Close', 'বন্ধ করুন')}
                tone="default"
                size="sm"
                onClick={() => setMobileSummaryOpen(false)}
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>
            {renderSummaryBody()}
          </div>
        )}
        <div className="px-2.5 min-[380px]:px-3.5 py-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((v) => !v)}
            aria-expanded={mobileSummaryOpen}
            aria-label={mobileSummaryOpen ? tr('Hide your box', 'বক্সের বিবরণ লুকান') : tr('Show your box', 'বক্সের বিবরণ দেখুন')}
            className="flex items-center gap-2 text-left min-w-0 cursor-pointer rounded-xl border border-[#E3CFC6] bg-[#FBF3EF] active:bg-[#F5E6E0] pl-1.5 pr-2.5 py-1.5 transition-colors"
          >
            <span
              className={`w-8 h-8 shrink-0 rounded-full bg-[#B86B77] text-white flex items-center justify-center shadow-sm ${
                mobileSummaryOpen ? '' : 'animate-bounce motion-reduce:animate-none'
              }`}
            >
              {mobileSummaryOpen ? <ChevronDown className="w-5 h-5" strokeWidth={2.5} /> : <ChevronUp className="w-5 h-5" strokeWidth={2.5} />}
            </span>
            <div className="min-w-0">
              <p className="text-[0.6875rem] min-[380px]:text-xs font-semibold text-[#8E4A56] leading-tight truncate">
                {mobileSummaryOpen
                  ? tr('Hide', 'লুকান')
                  : tr('See your box', 'আপনার বক্স')}
              </p>
              <p className="text-[0.625rem] text-[#6F6561] leading-tight tabular-nums truncate">
                {num(breakdown.itemCount)} {tr(breakdown.itemCount === 1 ? 'gift' : 'gifts', 'টি উপহার')}
                {selectedBox ? ` · ${num(capacitySummary.effectivePercent)}%` : ''}
              </p>
              <PriceText amount={breakdown.subtotal} size="md" className="font-bold block leading-tight" />
            </div>
          </button>
          <div className="flex items-center gap-1.5 min-[380px]:gap-2 shrink-0">
            <Button
              variant="soft"
              size="sm"
              onClick={handleAddToBagAndCheckout}
              disabled={!builderConfig.boxId}
              className="px-2.5 min-[380px]:px-3 rounded-xl"
            >
              {tr('Bag', 'ব্যাগে')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleOrderNow}
              disabled={!builderConfig.boxId}
              className="px-2.5 min-[380px]:px-3 rounded-xl"
            >
              {tr('Order Now', 'অর্ডার করুন')}
            </Button>
          </div>
        </div>
      </div>

      <BoxFullModal
        alert={boxFullAlert}
        upgradeOptions={upgradeOptions}
        onDismiss={dismissBoxFullAlert}
        onSwitchBox={handleSwitchBoxFromModal}
        onViewAllBoxes={() => {
          dismissBoxFullAlert();
          handleGoStep(1);
        }}
        onReviewItems={() => {
          dismissBoxFullAlert();
          setMobileSummaryOpen(true);
        }}
      />
    </div>
    </div>
  );
}

type Tr = (en: string, bn: string) => string;

/** Page title for each step, with the step's own name picked out in the brand colour. */
function stepHeading(
  step: BuilderStepDef,
  tr: Tr,
  bn: boolean
): { before: string; accent: string; after: string; sub: string } {
  const make = (enBefore: string, bnAfter: string, sub: string) =>
    bn ? { before: '', accent: step.label, after: bnAfter, sub } : { before: enBefore, accent: step.label, after: '', sub };
  switch (step.kind) {
    case 'box':
      return bn
        ? { before: '', accent: 'গিফট বক্স', after: ' বেছে নিন', sub: 'শুরু করতে একটি বক্স বেছে নিন। প্রতিটি বক্সের মাপ ও দাম সাথেই দেওয়া আছে।' }
        : { before: 'Choose your ', accent: 'Gift Box', after: '', sub: 'Pick a box to start. Each box shows its size and price.' };
    case 'wrap':
      return make('Pick a ', ' বেছে নিন', tr('Tap a paper to see it on your box in the preview.', 'যেকোনো পেপারে ট্যাপ করলে প্রিভিউতে আপনার বক্সের ওপর সেটি দেখতে পাবেন।'));
    case 'ribbon':
      return make('Add a ', ' যোগ করুন', tr('Choose the ribbon, its colour and a bow. This step is optional.', 'রিবন, তার রঙ আর বো বেছে নিন। এই ধাপটা ঐচ্ছিক।'));
    case 'card':
      return make('Write a ', ' লিখুন', tr('Pick a card and write a few words. We print it and put it in the box.', 'একটা কার্ড বেছে নিয়ে কয়েকটা কথা লিখুন। আমরা সেটা প্রিন্ট করে বক্সে দিয়ে দেব।'));
    default:
      return make('Add products to ', ' থেকে পণ্য যোগ করুন', tr('Choose your favourite items. Everything you add appears in your box on the right.', 'পছন্দের জিনিস বেছে নিন। যা যোগ করবেন, তা পাশের বক্সে দেখা যাবে।'));
  }
}
