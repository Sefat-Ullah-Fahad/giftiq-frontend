'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Gift, ShoppingBag } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { ProductArtwork } from '@/components/VisualAsset';
import { ProductCard } from '@/components/ProductCard';
import { ProductReviews } from '@/components/ProductReviews';
import { WishlistButton } from '@/components/WishlistButton';
import { Button, CatalogPending, PriceText, QuantityStepper } from '@/components/ui';
import { buildBuilderSteps, findCategoryStep } from '@/lib/builderSteps';
import { useLanguage } from '@/context/LanguageContext';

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

  const product = useMemo(
    () => catalog?.products.find((p) => p.slug === slug) || catalog?.products[0],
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

  const handleAddToCartRelated = useCallback(
    (p: Parameters<typeof addProductToCart>[0], vid: string) => addProductToCart(p, vid, 1),
    [addProductToCart]
  );

  const handleOpenDetail = useCallback(
    (nextSlug: string) => navigate('product', { productSlug: nextSlug }),
    [navigate]
  );

  if (!catalog) return <CatalogPending />;
  if (!product) return null;

  const activeVariant = product.variants.find((v) => v.id === variantId) || product.variants[0];
  const category = catalog.categories.find((c) => c.slug === product.category);
  const related = catalog.products
    .filter((p) => p.category === product.category && p.id !== product.id)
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:py-12 lg:pb-12">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('shop', { category: product.category })}
        leftIcon={<ArrowLeft className="w-4 h-4" />}
        className="mb-6 px-0 hover:bg-transparent text-[#6F6561] hover:text-[#231F20]"
      >
        {tr(
          `Back to ${category?.name || 'Shop'}`,
          `${category ? categoryName(category.slug, category.name) : 'শপ'}-এ ফিরুন`
        )}
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden bg-white border border-[#E7DDD5]">
            <ProductArtwork product={product} className="w-full h-full" />
          </div>
        </div>

        <div className="lg:col-span-6 lg:sticky lg:top-24 bg-white border border-[#E7DDD5] rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <p className="type-label text-[#8A756E]">
              {category ? categoryName(category.slug, category.name) : product.category}
              {product.subcategory && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{product.subcategory}</span>
                </>
              )}
              {product.brand && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{product.brand}</span>
                </>
              )}
            </p>
            <div className="mt-2 flex items-start justify-between gap-3">
              <h1 className="type-section-heading text-[#231F20] break-words">{product.name}</h1>
              <WishlistButton productId={product.id} className="shrink-0" />
            </div>
            <div className="mt-3">
              <PriceText amount={activeVariant?.price ?? product.basePrice} size="2xl" />
            </div>
          </div>

          <p className="text-[0.9375rem] text-[#6F6561] leading-[1.6]">{product.description}</p>

          {product.variants.length > 0 && (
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

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#F0E8E1]">
            <QuantityStepper
              value={qty}
              onDecrement={() => setQty((q) => Math.max(1, q - 1))}
              onIncrement={() => setQty((q) => Math.min(activeVariant?.stock || 20, q + 1))}
              disableDecrement={qty <= 1}
              disableIncrement={qty >= (activeVariant?.stock || 20)}
              size="md"
            />
            <span className="text-xs text-[#6F6561] tabular-nums">
              {activeVariant && activeVariant.stock > 0
                ? tr(`${activeVariant.stock} in stock`, `${num(activeVariant.stock)}টি স্টকে আছে`)
                : tr('Out of stock right now', 'এখন স্টকে নেই')}
            </span>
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
              {tr(
                `Add to Bag · ${price(totalLinePrice)}`,
                `ব্যাগে যোগ করুন · ${price(totalLinePrice)}`
              )}
            </Button>
          </div>

          <div className="pt-4 border-t border-[#F0E8E1] text-xs text-[#6F6561] space-y-1">
            <p className="break-words">
              {tr('Fits in: ', 'যে বক্সে আঁটবে: ')}
              {product.boxCompatibility.includes('all')
                ? tr('any gift box with enough room', 'জায়গা থাকলে যেকোনো গিফট বক্সে')
                : product.boxCompatibility
                    .map((id) => catalog.boxes.find((b) => b.id === id)?.name || id)
                    .join(', ')}
              {tr('.', '।')}
            </p>
            <p>
              {tr(
                `Delivery all over Bangladesh. Inside Dhaka: ${catalog.delivery.estimatedInsideDhaka}. Outside Dhaka: ${catalog.delivery.estimatedOutsideDhaka}.`,
                `সারা বাংলাদেশে ডেলিভারি। ঢাকার ভেতরে ${catalog.delivery.estimatedInsideDhaka}, ঢাকার বাইরে ${catalog.delivery.estimatedOutsideDhaka}।`
              )}
            </p>
          </div>
        </div>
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
