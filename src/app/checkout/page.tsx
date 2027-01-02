import type { Metadata } from 'next';
import { CheckoutView } from '@/components/views/CheckoutView';

// Private page: kept out of search results.
export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <CheckoutView />;
}
