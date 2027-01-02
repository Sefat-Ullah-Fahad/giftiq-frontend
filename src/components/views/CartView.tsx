'use client';

import React, { useState } from 'react';
import { ArrowRight, Gift, Mail, Minus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { findProductAndVariant } from '@/lib/format';
import { ProductArtwork } from '@/components/VisualAsset';
import { sanitizeImageUrl } from '@/lib/safeUrl';
import type { CartEntry, CatalogSnapshot } from '@/types';
import { Button, Card, CatalogPending, EmptyState, IconButton, Input, PriceText, QuantityStepper } from '@/components/ui';
import { optimizedImage } from '@/lib/imageUrl';

export function CartView() {
  const {
    catalog,
    cart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    applyCoupon,
    clearCoupon,
    updateCartQty,
    removeCartEntry,
    changeBoxItemInCart,
    navigate,
  } = useStore();
  const { tr, num, price } = useLanguage();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  if (!catalog) return <CatalogPending />;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    setCouponError(null);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err) {
      setCouponError(
        err instanceof Error ? err.message : tr('This coupon code is not valid.', 'এই কুপন কোডটি সঠিক নয়।')
      );
    } finally {
      setApplying(false);
    }
  };

  if (cart.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="w-10 h-10" strokeWidth={1.5} />}
        title={tr('Your bag is empty', 'আপনার ব্যাগ খালি')}
        description={tr(
          'Build your own gift box, or pick a ready-made box or a single gift.',
          'নিজের পছন্দমতো গিফট বক্স বানান, অথবা রেডি-মেড বক্স বা আলাদা গিফট বেছে নিন।'
        )}
        actions={
          <>
            <Button variant="primary" size="lg" onClick={() => navigate('builder', { step: 1 })}>
              {tr('Build Your Gift Box', 'গিফট বক্স তৈরি করুন')}
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate('shop')}>
              {tr('See All Products', 'সব প্রোডাক্ট দেখুন')}
            </Button>
          </>
        }
      />
    );
  }

  const estimatedTotal = Math.max(0, cartSubtotal - couponDiscount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-28 lg:pb-12">
      <div className="pb-6 border-b border-[#E7DDD5]">
        <h1 className="font-display text-2xl min-[400px]:text-3xl sm:text-4xl font-semibold text-[#231F20]">
          {tr('Your Bag', 'আপনার ব্যাগ')}
        </h1>
        <p className="mt-1 text-sm text-[#6F6561] tabular-nums">
          {tr(
            `${cart.length} ${cart.length === 1 ? 'item' : 'items'} in your bag`,
            `ব্যাগে ${num(cart.length)}টি আইটেম আছে`
          )}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          {cart.map((entry) => {
            const isCustom = entry.type === 'custom-box' && entry.giftConfig;
            const box = isCustom ? catalog.boxes.find((b) => b.id === entry.giftConfig?.boxId) : null;
            const paper = isCustom ? catalog.wrappingPapers.find((w) => w.id === entry.giftConfig?.wrappingPaperId) : null;
            const ribbon = isCustom ? catalog.ribbonColors.find((c) => c.id === entry.giftConfig?.ribbonColorId) : null;

            return (
              <Card key={entry.id} padded>
                <div className="flex flex-row gap-3.5 sm:gap-5">
                  <CartThumb entry={entry} catalog={catalog} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[0.6875rem] text-[#8A756E]">
                          {entry.type === 'custom-box'
                            ? tr('Custom Gift Box', 'কাস্টম গিফট বক্স')
                            : entry.type === 'ready-made'
                            ? tr('Ready-Made Gift Box', 'রেডি-মেড গিফট বক্স')
                            : tr('Single Gift', 'আলাদা গিফট')}
                        </p>
                        <h2 className="mt-0.5 font-display text-base min-[400px]:text-lg sm:text-xl font-semibold text-[#231F20] break-words leading-snug">
                          {entry.title}
                        </h2>
                        {isCustom && (
                          <p className="mt-1 text-xs text-[#6F6561]">
                            {[box?.colorName, paper?.name, ribbon?.name].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      <IconButton
                        label={tr(`Remove ${entry.title}`, `ব্যাগ থেকে ${entry.title} সরান`)}
                        tone="danger"
                        size="sm"
                        onClick={() => removeCartEntry(entry.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F0E8E1]">
                      <QuantityStepper
                        value={entry.quantity}
                        onDecrement={() => updateCartQty(entry.id, -1)}
                        onIncrement={() => updateCartQty(entry.id, 1)}
                        size="sm"
                        label={entry.title}
                      />
                      <PriceText amount={entry.unitPrice * entry.quantity} size="lg" />
                    </div>

                  </div>
                </div>
                    {/* What is inside the box: always shown, no click needed */}
                    {isCustom && entry.giftConfig && (() => {
                      const cfg = entry.giftConfig;
                      const rows = [
                        ...cfg.selectedProducts.map((sel) => ({ sel, extra: false })),
                        ...cfg.packagingExtras.map((sel) => ({ sel, extra: true })),
                      ]
                        .map(({ sel, extra }) => ({ sel, extra, ...findProductAndVariant(catalog.products, sel.productId, sel.variantId) }))
                        .filter((r) => r.product);
                      const message = cfg.messageCard.message?.trim();
                      if (rows.length === 0 && !message) return null;
                      return (
                        <div className="mt-4 sm:ml-[8.25rem] rounded-xl bg-[#FAF6F2] border border-[#EFE5DD] p-3 sm:p-4">
                          {rows.length > 0 && (
                            <>
                              <p className="text-xs font-semibold text-[#231F20]">
                                {tr(`Inside the box (${rows.length})`, `বক্সের ভেতরে (${num(rows.length)})`)}
                              </p>
                              <ul className="mt-2.5 space-y-2">
                                {rows.map(({ sel, extra, product, variant }) => (
                                  <li
                                    key={`${extra ? 'ex-' : ''}${sel.productId}-${sel.variantId}`}
                                    className="flex items-center gap-2.5 sm:gap-3 min-w-0"
                                  >
                                    <div className="w-11 h-11 shrink-0 rounded-lg overflow-hidden bg-white border border-[#E7DDD5]">
                                      <ProductArtwork product={product!} fit="contain" className="w-full h-full !p-1" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm text-[#231F20] font-medium line-clamp-2 break-words leading-snug">{product!.name}</p>
                                      <p className="text-[0.6875rem] sm:text-xs text-[#8A756E] truncate">
                                        {extra && <span className="font-medium text-[#9F5561]">{tr('Extra', 'এক্সট্রা')} · </span>}
                                        {[product!.company || product!.brand, variant?.label].filter(Boolean).join(' · ')}
                                      </p>
                                    </div>
                                    <div className="text-right shrink-0 tabular-nums">
                                      <p className="text-xs sm:text-sm font-semibold text-[#231F20]">
                                        {price((variant?.price || 0) * sel.quantity)}
                                      </p>
                                      <div className="mt-1 inline-flex items-center rounded-md border border-[#E3D6CC] bg-white">
                                        <button
                                          type="button"
                                          onClick={() => changeBoxItemInCart(entry.id, extra ? 'packagingExtras' : 'selectedProducts', sel.productId, sel.variantId, -1)}
                                          aria-label={tr(`Take one ${product!.name} out`, `একটি ${product!.name} কমান`)}
                                          className="w-6 h-6 flex items-center justify-center text-[#5A514D] hover:text-[#231F20] hover:bg-[#F4EDE7] rounded-l-md cursor-pointer transition-colors"
                                        >
                                          <Minus className="w-3 h-3" />
                                        </button>
                                        <span className="min-w-[1.75rem] px-1 text-[0.6875rem] sm:text-xs font-medium text-[#231F20] text-center">
                                          × {num(sel.quantity)}
                                        </span>
                                      </div>
                                    </div>
                                    <IconButton
                                      label={tr(`Remove ${product!.name} from the box`, `বক্স থেকে ${product!.name} সরান`)}
                                      tone="danger"
                                      size="sm"
                                      onClick={() => changeBoxItemInCart(entry.id, extra ? 'packagingExtras' : 'selectedProducts', sel.productId, sel.variantId, -sel.quantity)}
                                      className="shrink-0 -mr-1"
                                    >
                                      <X className="w-4 h-4" />
                                    </IconButton>
                                  </li>
                                ))}
                              </ul>
                            </>
                          )}
                          {message && (
                            <div className={`flex items-start gap-2 text-xs text-[#5A514D] ${rows.length > 0 ? 'mt-3 pt-3 border-t border-[#E7DDD5]' : ''}`}>
                              <Mail className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#9F5561]" aria-hidden="true" />
                              <p className="min-w-0 break-words">
                                <span className="font-semibold text-[#231F20]">{tr('Card message', 'কার্ডের লেখা')}: </span>
                                <span className="italic">“{message}”</span>
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })()}
              </Card>
            );
          })}
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E7DDD5] rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-xl font-semibold text-[#231F20]">
            {tr('Order Summary', 'অর্ডার সামারি')}
          </h2>

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label className="text-xs font-medium text-[#5A514D] flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              {tr('Coupon Code', 'কুপন কোড')}
            </label>
            <div className="flex gap-2">
              <Input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder={tr('Enter coupon code', 'কুপন কোড লিখুন')}
                className="flex-1 min-w-0 uppercase py-2"
              />
              <Button type="submit" variant="dark" size="sm" disabled={applying}>
                {tr('Apply', 'ব্যবহার করুন')}
              </Button>
            </div>
            {couponError && <p className="text-xs text-[#9E3D47]">{couponError}</p>}
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-[#234E2E] bg-[#F0F7F2] px-3 py-1.5 rounded-lg">
                <span>
                  {tr(`${appliedCoupon.code} applied`, `${appliedCoupon.code} কুপন যোগ হয়েছে`)}
                </span>
                <button type="button" onClick={clearCoupon} className="underline cursor-pointer">
                  {tr('Remove', 'বাদ দিন')}
                </button>
              </div>
            )}
          </form>

          <div className="space-y-2 pt-3 border-t border-[#F0E8E1] text-sm">
            <div className="flex justify-between text-[#5A514D]">
              <span>{tr('Subtotal', 'সাবটোটাল')}</span>
              <PriceText amount={cartSubtotal} size="sm" />
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#234E2E]">
                <span>{tr('Discount', 'ছাড়')}</span>
                <span className="tabular-nums font-medium">− {price(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5A514D]">
              <span>{tr('Delivery charge', 'ডেলিভারি চার্জ')}</span>
              <span className="text-xs">
                {tr('Shown at checkout', 'চেকআউটে দেখাবে')}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#D9CCC1] flex items-baseline justify-between">
            <span className="font-medium text-[#231F20]">
              {tr('Total (before delivery)', 'মোট (ডেলিভারি চার্জ ছাড়া)')}
            </span>
            <PriceText amount={estimatedTotal} size="2xl" className="font-display" />
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => navigate('checkout')}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            {tr('Proceed to Checkout', 'চেকআউট করুন')}
          </Button>

          {catalog.delivery.freeDeliveryThreshold > 0 && (<p className="text-[0.6875rem] text-[#6F6561] text-center">
            {tr(
              `Free delivery inside Dhaka on orders of ${price(catalog.delivery.freeDeliveryThreshold)} or more.`,
              `${price(catalog.delivery.freeDeliveryThreshold)} বা তার বেশি অর্ডারে ঢাকার ভেতরে ফ্রি ডেলিভারি।`
            )}
          </p>)}
        </aside>
      </div>

      {/* Sticky Mobile Checkout Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/98 backdrop-blur-md border-t border-[#E7DDD5] shadow-[0_-6px_24px_rgba(35,31,32,0.08)] px-4 py-3 pb-safe">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[0.6875rem] text-[#6F6561]">{tr('Total (before delivery)', 'মোট (ডেলিভারি চার্জ ছাড়া)')}</p>
            <PriceText amount={estimatedTotal} size="lg" className="font-bold leading-tight" />
          </div>
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate('checkout')}
            rightIcon={<ArrowRight className="w-4 h-4" />}
            className="flex-1 max-w-[220px] rounded-xl"
          >
            {tr('Checkout', 'চেকআউট')}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * One picture per bag line, always the same square size: the product photo for a single gift,
 * the ready-made box photo, or the chosen box photo for a custom box.
 */
function CartThumb({ entry, catalog }: { entry: CartEntry; catalog: CatalogSnapshot }) {
  const [failed, setFailed] = useState(false);
  const frame =
    'relative w-20 h-20 min-[400px]:w-24 min-[400px]:h-24 sm:w-28 sm:h-28 shrink-0 rounded-2xl overflow-hidden bg-white border border-[#EDE3DD]';

  if (entry.type === 'single-product' && entry.productId) {
    const product = catalog.products.find((p) => p.id === entry.productId);
    if (product) {
      return (
        <div className={frame}>
          <ProductArtwork product={product} fit="contain" className="w-full h-full !p-1.5" />
        </div>
      );
    }
  }

  const readyMade = entry.type === 'ready-made' ? catalog.readyMadeBoxes.find((r) => r.id === entry.readyMadeId) : null;
  const boxId = entry.giftConfig?.boxId || readyMade?.boxId;
  const box = boxId ? catalog.boxes.find((b) => b.id === boxId) : null;
  const src = sanitizeImageUrl(readyMade?.image) || sanitizeImageUrl(box?.image);
  const itemCount = entry.giftConfig
    ? entry.giftConfig.selectedProducts.reduce((sum, it) => sum + it.quantity, 0)
    : 0;

  return (
    <div className={`${frame} bg-[#FBF5F3]`}>
      {src && !failed ? (
        <img
          src={optimizedImage(src, 320)}
          alt={entry.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="w-full h-full flex items-center justify-center text-[#C99AA2]">
          <Gift className="w-8 h-8" strokeWidth={1.5} aria-hidden="true" />
        </span>
      )}
      {itemCount > 0 && (
        <span className="absolute bottom-1.5 right-1.5 rounded-full bg-[#231F20]/80 px-1.5 py-0.5 text-[0.625rem] font-semibold text-white tabular-nums">
          {itemCount}
        </span>
      )}
    </div>
  );
}
