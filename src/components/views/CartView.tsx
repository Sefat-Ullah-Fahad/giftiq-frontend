'use client';

import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { findProductAndVariant } from '@/lib/format';
import { GiftBoxPreview } from '@/components/GiftBoxPreview';
import { Button, Card, CatalogPending, EmptyState, IconButton, Input, PriceText, QuantityStepper } from '@/components/ui';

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
    navigate,
  } = useStore();
  const { tr, num, price } = useLanguage();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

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
            const isOpen = expanded[entry.id];
            const box = isCustom ? catalog.boxes.find((b) => b.id === entry.giftConfig?.boxId) : null;
            const paper = isCustom ? catalog.wrappingPapers.find((w) => w.id === entry.giftConfig?.wrappingPaperId) : null;
            const ribbon = isCustom ? catalog.ribbonColors.find((c) => c.id === entry.giftConfig?.ribbonColorId) : null;

            return (
              <Card key={entry.id} padded>
                <div className="flex flex-col sm:flex-row gap-5">
                  {isCustom && entry.giftConfig ? (
                    <div className="sm:w-44 shrink-0">
                      <GiftBoxPreview config={entry.giftConfig} catalog={catalog} compact />
                    </div>
                  ) : (
                    <div className="sm:w-32 h-24 shrink-0 rounded-xl bg-[#F4EDE7] border border-[#E7DDD5] flex items-center justify-center text-xs font-display text-[#6F6561] text-center px-2">
                      {entry.type === 'ready-made'
                        ? tr('Ready-Made Box', 'রেডি-মেড বক্স')
                        : tr('Single Gift', 'আলাদা গিফট')}
                    </div>
                  )}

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
                        <h2 className="mt-0.5 font-display text-xl font-semibold text-[#231F20] break-words">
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

                    {isCustom && entry.giftConfig && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => setExpanded((prev) => ({ ...prev, [entry.id]: !prev[entry.id] }))}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#6F6561] hover:text-[#231F20] cursor-pointer"
                        >
                          {isOpen
                            ? tr("Hide what's inside", 'ভেতরের জিনিস লুকান')
                            : tr("See what's inside and the card message", 'ভেতরে কী আছে ও কার্ডের লেখা দেখুন')}
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isOpen && (
                          <div className="mt-3 p-3.5 rounded-lg bg-[#FAF6F2] border border-[#E7DDD5] text-xs space-y-1.5 text-[#5A514D]">
                            {entry.giftConfig.selectedProducts.map((sel) => {
                              const { product, variant } = findProductAndVariant(catalog.products, sel.productId, sel.variantId);
                              return product ? (
                                <p key={`${sel.productId}-${sel.variantId}`}>
                                  {num(sel.quantity)}× {product.name} ({variant?.label}) · {price((variant?.price || 0) * sel.quantity)}
                                </p>
                              ) : null;
                            })}
                            {entry.giftConfig.packagingExtras.map((sel) => {
                              const { product, variant } = findProductAndVariant(catalog.products, sel.productId, sel.variantId);
                              return product ? (
                                <p key={`ex-${sel.productId}-${sel.variantId}`}>
                                  {tr('Extra', 'এক্সট্রা')}: {num(sel.quantity)}× {product.name} · {price((variant?.price || 0) * sel.quantity)}
                                </p>
                              ) : null;
                            })}
                            {entry.giftConfig.messageCard.message && (
                              <p className="pt-1.5 border-t border-[#E7DDD5] italic">
                                {tr('Card', 'কার্ড')}: “{entry.giftConfig.messageCard.message}”
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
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
