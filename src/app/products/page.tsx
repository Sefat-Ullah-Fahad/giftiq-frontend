'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShopView } from '@/components/views/ShopView';
import { PageLoader } from '@/components/ui';

function ProductsRouteContent() {
  const searchParams = useSearchParams();
  const category = searchParams?.get('category') || undefined;
  return <ShopView initialCategory={category} />;
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ProductsRouteContent />
    </Suspense>
  );
}
