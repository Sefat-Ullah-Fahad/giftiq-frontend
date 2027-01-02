import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageLoader } from '@/components/ui';
import { AccountView } from '@/components/views/AccountView';

// Private page: kept out of search results.
export const metadata: Metadata = {
  title: 'My Account',
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AccountView />
    </Suspense>
  );
}
