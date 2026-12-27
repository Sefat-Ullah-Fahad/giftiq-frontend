'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShopView } from '@/components/views/ShopView';
import { LoadingSpinner } from '@/components/ui';

function ShopRouteContent() {
  const searchParams = useSearchParams();
  const category = searchParams?.get('category') || undefined;
  return <ShopView initialCategory={category} />;
}

export default function ShopPage() {
  return (
    <Suspense fallback={<LoadingSpinner label="Loading gifts…" />}>
      <ShopRouteContent />
    </Suspense>
  );
}
