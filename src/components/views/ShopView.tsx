'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { ProductCard } from '@/components/ProductCard';
import {
  Button,
  EmptyState,
  FilterChipBar,
  Input,
  SectionHeader,
  Select,
  ShowMoreBar,
  CatalogPending,
} from '@/components/ui';

const ITEMS_PER_PAGE = 8;

export function ShopView({
  categoriesView = false,
  initialCategory,
}: {
  categoriesView?: boolean;
  initialCategory?: string;
}) {
  const { catalog, selectedCategory, navigate, addProductToCart } = useStore();
  const { tr, num, categoryName, categoryShort } = useLanguage();
  const [activeCat, setActiveCat] = useState<string>(initialCategory || selectedCategory || 'all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'name'>('featured');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [activeCat, search, sortBy]);

  useEffect(() => {
    if (initialCategory) {
      setActiveCat(initialCategory);
    }
  }, [initialCategory]);

  const activeCategories = useMemo(
    () =>
      catalog
        ? catalog.categories.filter((c) => c.isActive).sort((a, b) => a.displayOrder - b.displayOrder)
        : [],
    [catalog]
  );

  const chipItems = useMemo(() => {
    if (!catalog) return [];
    return [
      { key: 'all', label: tr(`All (${catalog.products.length})`, `সব (${num(catalog.products.length)})`) },
      ...activeCategories.map((c) => ({ key: c.slug, label: categoryShort(c.slug, c.shortName) })),
    ];
  }, [catalog, activeCategories, tr, num, categoryShort]);

  const filteredProducts = useMemo(() => {
    if (!catalog) return [];
    const q = search.trim().toLowerCase();
    const list = catalog.products.filter((p) => {
      const catMatch = activeCat === 'all' || p.category === activeCat;
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.basePrice - b.basePrice);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.basePrice - a.basePrice);
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return [...list].sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  }, [catalog, activeCat, search, sortBy]);

  const handleSelectCategory = useCallback(
    (slug: string) => {
      setActiveCat(slug);
      navigate('shop', { category: slug });
    },
    [navigate]
  );

  const handleOpenDetail = useCallback(
    (slug: string) => navigate('product', { productSlug: slug }),
    [navigate]
  );

  const handleAddToCart = useCallback(
    (product: Parameters<typeof addProductToCart>[0], vid: string) => addProductToCart(product, vid, 1),
    [addProductToCart]
  );

  if (!catalog) return <CatalogPending />;

  if (categoriesView) {
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-10">
        <div className="max-w-2xl mb-5 sm:mb-10">
          <SectionHeader
            eyebrow={tr('Collections', 'কালেকশন')}
            title={tr('Gift Categories', 'গিফট ক্যাটাগরি')}
            description={tr(
              'Browse every gift family available inside our custom gift box builder or order individually.',
              'আমাদের কাস্টম গিফট বক্স বিল্ডারের সব ক্যাটাগরি ঘুরে দেখুন অথবা আলাদা করে অর্ডার করুন।'
            )}
            as="h1"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
          {activeCategories.map((cat) => {
            const count = catalog.products.filter((p) => p.category === cat.slug).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate('shop', { category: cat.slug })}
                className="text-left group flex flex-col justify-between rounded-2xl bg-white border border-[#E7DDD5] hover:border-[#B86B77] transition-all cursor-pointer overflow-hidden"
              >
                <div>
                  {cat.image && (
                    <div className="aspect-[16/10] w-full bg-[#F5EFEA] overflow-hidden border-b border-[#F0E8E1]">
                      <img
                        src={cat.image}
                        alt={categoryName(cat.slug, cat.name)}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.parentElement?.classList.add('hidden');
                        }}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-3.5 sm:p-6 pb-0">
                    <span className="text-xs text-[#8A756E]">
                      {cat.stepNumber
                        ? tr(`Step ${String(cat.stepNumber).padStart(2, '0')}`, `ধাপ ${num(String(cat.stepNumber).padStart(2, '0'))}`)
                        : tr('Collection', 'কালেকশন')}
                    </span>
                    <h2 className="mt-2 type-subheading text-[#231F20] group-hover:text-[#B86B77] transition-colors">
                      {categoryName(cat.slug, cat.name)}
                    </h2>
                    <p className="mt-2 text-sm text-[#6F6561] leading-relaxed">{cat.description}</p>
                  </div>
                </div>
                <div className="mx-6 my-6 pt-4 border-t border-[#F0E8E1] flex items-center justify-between text-xs font-medium text-[#231F20]">
                  <span className="tabular-nums">
                    {tr(`${count} products`, `${num(count)} টি প্রোডাক্ট`)}
                  </span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const activeCategoryObj = activeCategories.find((c) => c.slug === activeCat);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-[#E7DDD5]">
        <SectionHeader
          eyebrow={tr('Giftiq Catalog', 'Giftiq ক্যাটালগ')}
          title={
            activeCat === 'all'
              ? tr('Shop All Gifts', 'সব গিফট দেখুন')
              : activeCategoryObj
              ? categoryName(activeCategoryObj.slug, activeCategoryObj.name)
              : tr('Shop Gifts', 'গিফট শপ')
          }
          as="h1"
          action={
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('builder', { step: 1 })}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="text-[#B86B77] hover:text-[#231F20] px-0 hover:bg-transparent"
            >
              {tr('Build a custom box instead', 'কাস্টম গিফট বক্স সাজান')}
            </Button>
          }
        />
      </div>

      {/* Filters Row */}
      <div className="py-5 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
        <FilterChipBar items={chipItems} activeKey={activeCat} onSelect={handleSelectCategory} />

        <div className="flex flex-col min-[400px]:flex-row items-stretch min-[400px]:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-64 min-w-0">
            <Search className="w-4 h-4 text-[#8A7E79] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Search chocolates, jewelry…', 'চকলেট, জুয়েলারি খুঁজুন…')}
              className="pl-9 py-2.5"
            />
          </div>
          <Select
            aria-label={tr('Sort products', 'সাজান')}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="w-full min-[400px]:w-auto shrink-0 py-2.5"
          >
            <option value="featured">{tr('Featured', 'ফিচার্ড')}</option>
            <option value="price-asc">{tr('Price: Low', 'দাম: কম থেকে বেশি')}</option>
            <option value="price-desc">{tr('Price: High', 'দাম: বেশি থেকে কম')}</option>
            <option value="name">{tr('A–Z', 'নাম অনুযায়ী')}</option>
          </Select>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E7DDD5]">
          <EmptyState
            title={tr('No matching gifts found', 'কোনো গিফট পাওয়া যায়নি')}
            description={tr(
              'Try adjusting your search or exploring all categories.',
              'অন্য কিছু লিখে খুঁজুন অথবা সব ক্যাটাগরি দেখুন।'
            )}
            actions={
              <Button
                variant="dark"
                size="sm"
                onClick={() => {
                  setSearch('');
                  handleSelectCategory('all');
                }}
              >
                {tr('Reset Filters', 'ফিল্টার রিসেট করুন')}
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-5 lg:gap-6">
            {filteredProducts.slice(0, visibleCount).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                mode="shop"
                onAddToCart={handleAddToCart}
                onOpenDetail={handleOpenDetail}
              />
            ))}
          </div>
          <ShowMoreBar
            shownCount={visibleCount}
            totalCount={filteredProducts.length}
            pageSize={ITEMS_PER_PAGE}
            itemLabel={tr('products', 'প্রোডাক্ট')}
            allLabel={tr(
              `All Products (${filteredProducts.length})`,
              `সব প্রোডাক্ট (${num(filteredProducts.length)})`
            )}
            onShowMore={() => setVisibleCount((prev) => prev + ITEMS_PER_PAGE)}
            onShowAll={() => setVisibleCount(filteredProducts.length)}
            onShowLess={() => setVisibleCount(ITEMS_PER_PAGE)}
          />
        </>
      )}
    </div>
  );
}
