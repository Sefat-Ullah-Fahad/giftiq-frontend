'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import type { ReadyMadeBox } from '@/types';
import { ReadyMadeCard } from '@/components/ready-made/ReadyMadeCard';
import { CatalogPending, FilterChipBar, SectionHeader, ShowMoreBar } from '@/components/ui';

const ITEMS_PER_PAGE = 8;

export function ReadyMadeView() {
  const { catalog, addReadyMadeToCart, loadConfigIntoBuilder, navigate } = useStore();
  const { tr, num } = useLanguage();
  const [occasionFilter, setOccasionFilter] = useState('All');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [occasionFilter]);

  const occasions = useMemo(() => {
    if (!catalog) return [];
    const list = ['All', ...Array.from(new Set(catalog.readyMadeBoxes.map((b) => b.occasion)))];
    return list.map((occ) => ({ key: occ, label: occ === 'All' ? tr('All', 'সব') : occ }));
  }, [catalog, tr]);

  const visible = useMemo(() => {
    if (!catalog) return [];
    return catalog.readyMadeBoxes.filter(
      (b) => b.isAvailable && (occasionFilter === 'All' || b.occasion === occasionFilter)
    );
  }, [catalog, occasionFilter]);

  const handleCustomize = useCallback(
    (rm: ReadyMadeBox) => {
      loadConfigIntoBuilder(
        {
          id: `custom-from-${rm.id}-${Date.now()}`,
          boxId: rm.boxId,
          wrappingPaperId: rm.wrappingPaperId,
          ribbonTypeId: rm.ribbonTypeId,
          ribbonColorId: rm.ribbonColorId,
          bowStyleId: rm.bowStyleId,
          selectedProducts: rm.items,
          packagingExtras: rm.packagingExtras,
          messageCard: {
            designId: null,
            message: '',
            toName: '',
            fromName: '',
            fontFamily: 'serif',
            fontSize: 'md',
            fontColor: '#231F20',
            alignment: 'center',
          },
        },
        4
      );
    },
    [loadConfigIntoBuilder]
  );

  const handleOrderNow = useCallback(
    (rm: ReadyMadeBox) => {
      addReadyMadeToCart(rm);
      navigate('checkout');
    },
    [addReadyMadeToCart, navigate]
  );

  if (!catalog) return <CatalogPending />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-[#E7DDD5] space-y-5">
        <SectionHeader
          eyebrow={tr('Curated Sets', 'বাছাইকৃত সেট')}
          title={tr('Ready-Made Gift Boxes', 'রেডি-মেড গিফট বক্স')}
          description={tr(
            'Professionally composed editions ready to order immediately, or open any set inside the Gift Box Builder to swap ribbons, paper, or items.',
            'সরাসরি অর্ডারের জন্য তৈরি সুন্দর গিফট বক্স — অথবা বিল্ডারে খুলে রিবন, পেপার বা ভেতরের যেকোনো আইটেম পরিবর্তন করে নিন।'
          )}
          as="h1"
        />
        <FilterChipBar
          items={occasions}
          activeKey={occasionFilter}
          onSelect={setOccasionFilter}
        />
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-7">
        {visible.slice(0, visibleCount).map((rm) => (
          <ReadyMadeCard
            key={rm.id}
            edition={rm}
            catalog={catalog}
            showContents
            customizeLabel="Edit"
            onCustomize={handleCustomize}
            onOrderNow={handleOrderNow}
          />
        ))}
      </div>

      <ShowMoreBar
        shownCount={visibleCount}
        totalCount={visible.length}
        pageSize={ITEMS_PER_PAGE}
        itemLabel={tr('gift boxes', 'গিফট বক্স')}
        allLabel={tr(
          `All Gift Boxes (${visible.length})`,
          `সব গিফট বক্স (${num(visible.length)})`
        )}
        onShowMore={() => setVisibleCount((prev) => prev + ITEMS_PER_PAGE)}
        onShowAll={() => setVisibleCount(visible.length)}
        onShowLess={() => setVisibleCount(ITEMS_PER_PAGE)}
      />
    </div>
  );
}
