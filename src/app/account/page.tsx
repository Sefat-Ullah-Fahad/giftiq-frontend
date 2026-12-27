import { Suspense } from 'react';
import { AccountView } from '@/components/views/AccountView';

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto px-4 py-14 text-center text-sm text-[#6F6561]">Loading…</div>}>
      <AccountView />
    </Suspense>
  );
}
