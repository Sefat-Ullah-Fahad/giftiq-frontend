'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { LanguageProvider } from '@/context/LanguageContext';
import { StoreProvider } from '@/context/StoreContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { BusyIndicator, ConfirmHost, ToastStack } from '@/components/ui';
import type { CatalogSnapshot } from '@/types';

function ShellLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const isAdminRoute = pathname.startsWith('/admin');
  const isAccountRoute = pathname.startsWith('/account');

  if (isAdminRoute) {
    return (
      <div className="admin-console min-h-screen flex flex-col bg-[#F1F5F9] text-[#0F172A]">
        <main className="flex-1">{children}</main>
        <ToastStack />
        <ConfirmHost />
        <BusyIndicator tone="admin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FCF9F6] text-[#231F20]">
      <Header />
      <main className="flex-1 pb-16 md:pb-0">{children}</main>
      {!isAccountRoute && <Footer />}
      <MobileBottomNav />
      <ToastStack />
      <ConfirmHost />
      <BusyIndicator />
    </div>
  );
}

export function AppShell({
  children,
  initialCatalog = null,
}: {
  children: React.ReactNode;
  /** Catalog fetched on the server, so the first HTML already holds the products (good for search engines). */
  initialCatalog?: CatalogSnapshot | null;
}) {
  return (
    <LanguageProvider>
      <StoreProvider initialCatalog={initialCatalog}>
        <NotificationProvider>
          <ShellLayout>{children}</ShellLayout>
        </NotificationProvider>
      </StoreProvider>
    </LanguageProvider>
  );
}
