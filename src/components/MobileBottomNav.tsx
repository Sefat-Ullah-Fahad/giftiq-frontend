'use client';

import React, { memo } from 'react';
import Link from 'next/link';
import { Gift, Home, PackageCheck, ShoppingBag, Store } from 'lucide-react';
import { useStore, routeToHref } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import type { PageRoute } from '@/types';

export const MobileBottomNav = memo(function MobileBottomNav() {
  const { route, cartCount } = useStore();
  const { tr, num } = useLanguage();

  if (route === 'builder' || route === 'checkout' || route === 'cart' || route === 'product') {
    return null;
  }

  const items: Array<{
    label: string;
    route: PageRoute;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    { label: tr('Home', 'হোম'), route: 'home', icon: Home },
    { label: tr('Build', 'তৈরি'), route: 'builder', icon: Gift },
    { label: tr('Shop', 'শপ'), route: 'shop', icon: Store },
    { label: tr('Ready', 'রেডি'), route: 'ready-made', icon: PackageCheck },
    { label: tr('Bag', 'ব্যাগ'), route: 'cart', icon: ShoppingBag },
  ];

  return (
    <nav
      aria-label={tr('Mobile quick navigation', 'মোবাইল কুইক নেভিগেশন')}
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FCF9F6]/98 backdrop-blur-md border-t border-[#E7DDD5] shadow-[0_-4px_20px_rgba(35,31,32,0.06)] pb-safe"
    >
      <div className="grid grid-cols-5 h-15">
        {items.map(({ label, route: target, icon: Icon }) => {
          const active = route === target || (target === 'shop' && route === 'categories');
          const isBuild = target === 'builder';
          return (
            <Link
              key={target}
              href={routeToHref(target)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium leading-tight transition-colors active:scale-95 ${
                isBuild && !active
                  ? 'text-[#B86B77]'
                  : active
                  ? 'text-[#B86B77] font-semibold'
                  : 'text-[#6F6561]'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon className="w-5 h-5" strokeWidth={active || isBuild ? 2.1 : 1.7} />
                {target === 'cart' && cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B86B77] text-white text-[0.5625rem] font-bold flex items-center justify-center tabular-nums">
                    {cartCount > 9 ? `${num(9)}+` : num(cartCount)}
                  </span>
                )}
              </span>
              <span>{label}</span>
              {active && (
                <span className="absolute top-0 left-1/4 right-1/4 h-[2px] bg-[#B86B77] rounded-b" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
});
