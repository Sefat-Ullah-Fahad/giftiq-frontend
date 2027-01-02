import type { Metadata } from 'next';
import { CartView } from '@/components/views/CartView';

// Private page: kept out of search results.
export const metadata: Metadata = {
  title: 'Your Bag',
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return <CartView />;
}
