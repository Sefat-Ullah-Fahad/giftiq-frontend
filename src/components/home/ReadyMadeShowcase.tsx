'use client';

import React, { memo, useCallback, useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import type { ReadyMadeBox } from '@/types';
import { ReadyMadeCard } from '@/components/ready-made/ReadyMadeCard';
import { Button, PageLoader, SectionHeader } from '@/components/ui';

export const ReadyMadeShowcase = memo(function ReadyMadeShowcase() {
  const { catalog, loading, navigate, addReadyMadeToCart, loadConfigIntoBuilder } = useStore();
  const { tr } = useLanguage();

  const featuredReadyMade = useMemo(
    () => (catalog ? catalog.readyMadeBoxes.filter((b) => b.isAvailable).slice(0, 3) : []),
    [catalog]
  );

  const handleCustomize = useCallback(
    (rm: ReadyMadeBox) => {
      loadConfigIntoBuilder(
        {
          id: `rm-edit-${Date.now()}`,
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

  if (!catalog && loading) {
    return (
      <section className="border-t border-[#E7DDD5]">
        <PageLoader />
      </section>
    );
  }
  if (!catalog || featuredReadyMade.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-14 border-t border-[#E7DDD5]">
      <SectionHeader
        eyebrow={tr('Ready to order', 'সরাসরি অর্ডার করুন')}
        title={tr('Ready-made gift boxes', 'রেডি-মেড গিফট বক্স')}
        as="h2"
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('ready-made')}
            rightIcon={<ArrowRight className="w-4 h-4" />}
            className="text-[#231F20] hover:text-[#B86B77] px-0 hover:bg-transparent"
          >
            {tr('See all ready-made boxes', 'সব রেডি-মেড বক্স দেখুন')}
          </Button>
        }
      />

      <div className="mt-5 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6 lg:gap-7">
        {featuredReadyMade.map((rm) => (
          <ReadyMadeCard
            key={rm.id}
            edition={rm}
            catalog={catalog}
            onCustomize={handleCustomize}
            onOrderNow={handleOrderNow}
          />
        ))}
      </div>
    </section>
  );
});
