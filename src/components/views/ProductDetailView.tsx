'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Banknote,
  ChevronRight,
  Gift,
  MessageCircle,
  PackageCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { ProductArtwork } from '@/components/VisualAsset';
import { ProductCard } from '@/components/ProductCard';
import { ProductReviews } from '@/components/ProductReviews';
import { WishlistButton } from '@/components/WishlistButton';
import { Button, CatalogPending, PriceText, QuantityStepper } from '@/components/ui';
import { buildBuilderSteps, findCategoryStep } from '@/lib/builderSteps';
import { useLanguage } from '@/context/LanguageContext';
import { trackEcommerce } from '@/lib/analytics';

export function ProductDetailView({ slug }: { slug: string }) {
  const {
    catalog,
    navigate,
    addProductToCart,
    toggleBoxItem,
    builderConfig,
    setBuilderStep,
    notify,
  } = useStore();
  const { tr, num, price, categoryName } = useLanguage();
  const { user } = useStore();

  const product = useMemo(
    // Only this exact product; never a different one in its place.
    () => catalog?.products.find((p) => p.slug === slug && p.isAvailable),
    [catalog, slug]
  );

  const [variantId, setVariantId] = useState(product?.variants[0]?.id || '');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product?.variants[0]?.id) {
      setVariantId(product.variants[0].id);
      setQty(1);
    }
  }, [product?.id]);

  // GA4: product page viewed (once per product).
  useEffect(() => {
    if (!product) return;
    const v = product.variants[0];
    trackEcommerce('view_item', [
      {
        item_id: product.id,
        item_name: product.name,
        item_category: product.category,
        item_variant: v?.label,
        price: v?.price ?? product.basePrice,
        quantity: 1,
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  const handleAddToCartRelated = useCallback(
    (p: Parameters<typeof addProductToCart>[0], vid: string) => addProductToCart(p, vid, 1),
    [addProductToCart]
  );

  const handleOpenDetail = useCallback(
    (nextSlug: string) => navigate('product', { productSlug: nextSlug }),
    [navigate]
  );

  if (!catalog) return <CatalogPending />;
  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#231F20]">
          {tr('This product is not available', 'এই পণ্যটি এখন পাওয়া যাচ্ছে না')}
        </h1>
        <p className="mt-2 text-sm text-[#6F6561]">
          {tr('It may have been removed. Have a look at our other gifts.', 'এটি সরিয়ে নেওয়া হয়ে থাকতে পারে। আমাদের অন্য উপহারগুলো দেখুন।')}
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex px-6 py-3 text-sm font-semibold text-white bg-[#B86B77] hover:bg-[#9F5561] rounded-lg transition-colors"
        >
          {tr('See all products', 'সব পণ্য দেখুন')}
        </Link>
      </div>
    );
  }

  const activeVariant = product.variants.find((v) => v.id === variantId) || product.variants[0];
  const category = catalog.categories.find((c) => c.slug === product.category);
  const related = catalog.products
    .filter((p) => p.isAvailable && p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  // Only categories the admin put in the gift box builder can be added to a box.
  const boxStep = findCategoryStep(buildBuilderSteps(catalog, tr), product.category);

  const totalLinePrice = (activeVariant?.price ?? 0) * qty;
  const outOfStock = !activeVariant || activeVariant.stock <= 0;

  const handleAddToBox = () => {
    if (!activeVariant || !boxStep) return;
    if (!builderConfig.boxId) {
      notify(
        tr(
          `Choose a gift box first, then add ${product.name} to it.`,
          `আগে একটি গিফট বক্স বেছে নিন, তারপর ${product.name} যোগ করুন।`
        )
      );
      setBuilderStep(1);
      navigate('builder', { step: 1 });
    } else {
      // If the item does not fit, the store shows the box-full dialog; stay on this page.
      const added = toggleBoxItem(boxStep.bucket ?? 'selectedProducts', product.id, activeVariant.id, qty);
      if (!added) return;
      notify(tr('Added to your gift box.', 'আপনার গিফট বক্সে যোগ হয়েছে।'), 'success');
      const targetStep = boxStep.num;
      setBuilderStep(targetStep);
      navigate('builder', { step: targetStep });
    }
  };

  const brand = (product.company || product.brand || '').trim();
  const stockLeft = activeVariant?.stock ?? 0;
  const lowStock = !outOfStock && stockLeft <= 5;
  const sizeLabel = (product.weight || activeVariant?.label || '').trim();
  const netWeight = Number(activeVariant?.weightGrams ?? product.weightGrams ?? 0);
  const dims = activeVariant?.dimensionsCm ?? product.dimensionsCm;
  const categoryLabel = category ? categoryName(category.slug, category.name) : product.category;
  const fitsIn = product.boxCompatibility.includes('all')
    ? tr('Any gift box with enough room', 'জায়গা থাকলে যেকোনো গিফট বক্সে')
    : product.boxCompatibility.map((id) => catalog.boxes.find((b) => b.id === id)?.name || id).join(', ');

  // Only facts the admin entered are listed; empty rows are left out.
  const specs: { label: string; value: string }[] = [
    brand && { label: tr('Brand / Company', 'ব্র্যান্ড / কোম্পানি'), value: brand },
    product.subcategory && { label: tr('Type', 'ধরন'), value: product.subcategory },
    { label: tr('Category', 'ক্যাটাগরি'), value: categoryLabel },
    sizeLabel && { label: tr('Size / Weight', 'সাইজ / ওজন'), value: sizeLabel },
    product.variants.length > 1 && activeVariant && { label: tr('Selected option', 'বাছাই করা অপশন'), value: activeVariant.label },
    netWeight > 0 && { label: tr('Net weight', 'নেট ওজন'), value: netWeight >= 1000 ? `${num(+(netWeight / 1000).toFixed(2))} kg` : `${num(netWeight)} g` },
    dims && dims.length > 0 && dims.width > 0 && dims.height > 0 && {
      label: tr('Dimensions', 'মাপ'),
      value: `${num(dims.length)} × ${num(dims.width)} × ${num(dims.height)} cm`,
    },
    boxStep && { label: tr('Gift box', 'গিফট বক্স'), value: fitsIn },
  ].filter(Boolean) as { label: string; value: string }[];

  const delivery = catalog.delivery;
  const etaIn = (delivery.estimatedInsideDhaka || '').trim();
  const etaOut = (delivery.estimatedOutsideDhaka || '').trim();

  const stockPill = outOfStock ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4EDE7] px-2.5 py-1 text-xs font-semibold text-[#6F6561]">
      <span className="w-1.5 h-1.5 rounded-full bg-[#A39893]" aria-hidden="true" />
      {tr('Out of stock right now', 'এখন স্টকে নেই')}
    </span>
  ) : lowStock ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBEDEF] px-2.5 py-1 text-xs font-semibold text-[#9E3D47] tabular-nums">
      <span className="w-1.5 h-1.5 rounded-full bg-[#9E3D47] animate-pulse" aria-hidden="true" />
      {tr(`Only ${stockLeft} left`, `মাত্র ${num(stockLeft)}টি বাকি`)}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5EE] px-2.5 py-1 text-xs font-semibold text-[#2F6B45] tabular-nums">
      <span className="w-1.5 h-1.5 rounded-full bg-[#3E8E5B]" aria-hidden="true" />
      {tr(`In stock · ${stockLeft} available`, `স্টকে আছে · ${num(stockLeft)}টি`)}
    </span>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:py-10 lg:pb-12">
      <nav aria-label={tr('Breadcrumb', 'পথনির্দেশ')} className="mb-5 sm:mb-7 flex items-center gap-1 text-xs sm:text-sm text-[#8A756E] min-w-0">
        <Link href="/" className="hover:text-[#231F20] transition-colors shrink-0">{tr('Home', 'হোম')}</Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <Link href="/products" className="hover:text-[#231F20] transition-colors shrink-0">{tr('Products', 'প্রোডাক্ট')}</Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <Link
          href={`/products?category=${encodeURIComponent(product.category)}`}
          className="hover:text-[#231F20] transition-colors truncate"
        >
          {categoryLabel}
        </Link>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-white border border-[#E7DDD5]">
            <ProductArtwork product={product} fit="contain" className={`w-full h-full ${outOfStock ? 'opacity-60' : ''}`} />
            {product.isFeatured && (
              <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#9F5561] shadow-sm">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {tr('Featured', 'বাছাই করা')}
              </span>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="bg-white border border-[#E7DDD5] rounded-2xl p-5 sm:p-7 space-y-5">
            <div>
              {brand && (
                <p className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold uppercase tracking-[0.06em] text-[#9F5561]">
                  <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="break-words">{brand}</span>
                </p>
              )}
              <div className="mt-2 flex items-start justify-between gap-3">
                <h1 className="type-section-heading text-[#231F20] break-words">{product.name}</h1>
                <WishlistButton productId={product.id} className="shrink-0" />
              </div>
              {(product.subcategory || sizeLabel) && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {product.subcategory && (
                    <span className="rounded-md bg-[#F7F2EE] px-2 py-1 text-xs text-[#5A514D]">{product.subcategory}</span>
                  )}
                  {sizeLabel && (
                    <span className="rounded-md bg-[#F7F2EE] px-2 py-1 text-xs text-[#5A514D] tabular-nums">{sizeLabel}</span>
                  )}
                </div>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <PriceText amount={activeVariant?.price ?? product.basePrice} size="2xl" />
                {stockPill}
              </div>
            </div>

            {product.description && (
              <p className="text-[0.9375rem] text-[#5A514D] leading-[1.7] whitespace-pre-line">{product.description}</p>
            )}

            {product.variants.length > 1 && (
              <div>
                <p className="type-label font-semibold text-[#231F20] mb-2">
                  {tr('Choose an Option', 'সাইজ বা ধরন বেছে নিন')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {product.variants.map((v) => {
                    const selected = activeVariant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVariantId(v.id)}
                        aria-pressed={selected}
                        className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#FBF4F5] border-[#B86B77] text-[#231F20] font-semibold'
                            : 'bg-white border-[#E7DDD5] text-[#5A514D] hover:border-[#C9B3A9]'
                        }`}
                      >
                        <span>{v.label}</span>
                        <PriceText amount={v.price} size="xs" className="text-current" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#F0E8E1]">
              <span className="text-sm font-medium text-[#231F20]">{tr('Quantity', 'পরিমাণ')}</span>
              <QuantityStepper
                value={qty}
                onDecrement={() => setQty((q) => Math.max(1, q - 1))}
                onIncrement={() => setQty((q) => Math.min(activeVariant?.stock || 20, q + 1))}
                disableDecrement={qty <= 1}
                disableIncrement={qty >= (activeVariant?.stock || 20)}
                size="md"
              />
            </div>

            <div className="space-y-2.5">
              {boxStep && (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={outOfStock}
                  onClick={handleAddToBox}
                  leftIcon={<Gift className="w-4 h-4" />}
                >
                  {tr('Add to Gift Box', 'গিফট বক্সে যোগ করুন')}
                </Button>
              )}
              <Button
                variant="outline"
                size="lg"
                fullWidth
                disabled={outOfStock}
                onClick={() => activeVariant && addProductToCart(product, activeVariant.id, qty)}
                leftIcon={<ShoppingBag className="w-4 h-4" />}
                className="border-[#231F20] text-[#231F20] hover:bg-[#231F20] hover:text-white"
              >
                {tr(`Add to Bag · ${price(totalLinePrice)}`, `ব্যাগে যোগ করুন · ${price(totalLinePrice)}`)}
              </Button>
            </div>

            {/* What every order gets, taken from the store's real delivery settings */}
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <li className="flex items-center gap-2 rounded-xl bg-[#FAF6F2] px-3 py-2.5 text-xs text-[#5A514D]">
                <Truck className="w-4 h-4 shrink-0 text-[#9F5561]" aria-hidden="true" />
                <span>{tr('Delivery all over Bangladesh', 'সারা বাংলাদেশে ডেলিভারি')}</span>
              </li>
              <li className="flex items-center gap-2 rounded-xl bg-[#FAF6F2] px-3 py-2.5 text-xs text-[#5A514D]">
                <Banknote className="w-4 h-4 shrink-0 text-[#9F5561]" aria-hidden="true" />
                <span>{tr('Cash on delivery', 'ক্যাশ অন ডেলিভারি')}</span>
              </li>
              <li className="flex items-center gap-2 rounded-xl bg-[#FAF6F2] px-3 py-2.5 text-xs text-[#5A514D]">
                <PackageCheck className="w-4 h-4 shrink-0 text-[#9F5561]" aria-hidden="true" />
                <span>{tr('Track your order online', 'অনলাইনে অর্ডার ট্র্যাক করুন')}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Details + delivery */}
      <div className="mt-6 lg:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-[#E7DDD5] rounded-2xl p-5 sm:p-7">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-[#231F20]">
            {tr('Product details', 'পণ্যের বিস্তারিত')}
          </h2>
          <dl className="mt-4 divide-y divide-[#F0E8E1] border-y border-[#F0E8E1]">
            {specs.map((row) => (
              <div key={row.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-2.5 text-sm">
                <dt className="text-[#8A756E]">{row.label}</dt>
                <dd className="text-[#231F20] font-medium break-words">{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E7DDD5] rounded-2xl p-5 sm:p-7 space-y-4">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-[#231F20]">
            {tr('Delivery & payment', 'ডেলিভারি ও পেমেন্ট')}
          </h2>
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 shrink-0 mt-0.5 text-[#9F5561]" aria-hidden="true" />
            <div className="text-sm text-[#5A514D] space-y-1 min-w-0">
              <p className="font-medium text-[#231F20]">{tr('Delivery charge', 'ডেলিভারি চার্জ')}</p>
              <p className="tabular-nums">
                {tr('Inside Dhaka', 'ঢাকার ভেতরে')}: <span className="font-semibold text-[#231F20]">{price(delivery.insideDhakaCharge)}</span>
                {etaIn && <span className="text-[#8A756E]"> · {etaIn}</span>}
              </p>
              <p className="tabular-nums">
                {tr('Outside Dhaka', 'ঢাকার বাইরে')}: <span className="font-semibold text-[#231F20]">{price(delivery.outsideDhakaCharge)}</span>
                {etaOut && <span className="text-[#8A756E]"> · {etaOut}</span>}
              </p>
              {delivery.freeDeliveryThreshold > 0 && (
                <p className="text-xs text-[#2F6B45]">
                  {tr(
                    `Free delivery inside Dhaka on orders of ${price(delivery.freeDeliveryThreshold)} or more.`,
                    `${price(delivery.freeDeliveryThreshold)} বা তার বেশি অর্ডারে ঢাকার ভেতরে ডেলিভারি ফ্রি।`
                  )}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Banknote className="w-5 h-5 shrink-0 mt-0.5 text-[#9F5561]" aria-hidden="true" />
            <div className="text-sm text-[#5A514D] min-w-0">
              <p className="font-medium text-[#231F20]">{tr('Cash on delivery', 'ক্যাশ অন ডেলিভারি')}</p>
              <p>{tr('Pay in cash when your order arrives. No advance payment.', 'অর্ডার হাতে পেয়ে টাকা দিন। আগে কোনো টাকা দিতে হবে না।')}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MessageCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#9F5561]" aria-hidden="true" />
            <div className="text-sm text-[#5A514D] min-w-0">
              <p className="font-medium text-[#231F20]">{tr('Have a question?', 'কোনো প্রশ্ন আছে?')}</p>
              <p>
                {tr('Send us a message', 'আমাদের মেসেজ পাঠান')}{' '}
                <Link href="/contact" className="font-medium text-[#9F5561] underline-offset-2 hover:underline">
                  {tr('from the Contact page', 'যোগাযোগ পেজ থেকে')}
                </Link>
                {tr(
                  user ? '. The reply comes to your account.' : '. Sign in first; the reply comes to your account.',
                  user ? '। উত্তর আপনার অ্যাকাউন্টে আসবে।' : '। আগে সাইন ইন করুন, উত্তর আপনার অ্যাকাউন্টে আসবে।'
                )}
              </p>
            </div>
          </div>
        </section>
      </div>

      <ProductReviews productId={product.id} />

      {related.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#E7DDD5] pb-24 lg:pb-0">
          <h2 className="font-display text-2xl font-semibold text-[#231F20] mb-5">
            {tr(
              `More in ${category?.name || ''}`,
              `${category ? categoryName(category.slug, category.name) : ''}-এর আরও পণ্য`
            )}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                mode="shop"
                onAddToCart={handleAddToCartRelated}
                onOpenDetail={handleOpenDetail}
              />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/98 backdrop-blur-md border-t border-[#E7DDD5] shadow-[0_-6px_24px_rgba(35,31,32,0.08)] px-3 sm:px-4 py-2.5 sm:py-3 pb-safe">
        <div className="flex items-center gap-2 sm:gap-2.5">
          {boxStep && (
            <Button
              variant="soft"
              size="sm"
              disabled={outOfStock}
              onClick={handleAddToBox}
              leftIcon={<Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              className="flex-1 min-w-0 py-2.5 sm:py-3 px-2.5 sm:px-4 text-xs sm:text-sm rounded-xl"
            >
              {tr('Add to Box', 'বক্সে যোগ')}
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            disabled={outOfStock}
            onClick={() => {
              if (!activeVariant) return;
              addProductToCart(product, activeVariant.id, qty);
              navigate('checkout');
            }}
            leftIcon={<ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
            className="flex-1 min-w-0 py-2.5 sm:py-3 px-2.5 sm:px-4 text-xs sm:text-sm rounded-xl"
          >
            {tr(`Order · ${price(totalLinePrice)}`, `অর্ডার · ${price(totalLinePrice)}`)}
          </Button>
        </div>
      </div>
    </div>
  );
}
