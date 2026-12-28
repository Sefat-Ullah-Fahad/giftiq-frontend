import { Suspense } from 'react';
import { PageLoader } from '@/components/ui';
import { AccountView } from '@/components/views/AccountView';

export default function AccountPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AccountView />
    </Suspense>
  );
}
