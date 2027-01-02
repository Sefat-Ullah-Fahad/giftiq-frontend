import type { Metadata } from 'next';
import { AdminView } from '@/components/views/AdminView';

// Private page: kept out of search results.
export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminView />;
}
