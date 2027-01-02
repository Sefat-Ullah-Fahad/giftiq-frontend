import type { Metadata } from 'next';
import { TrackOrderView } from '@/components/views/TrackOrderView';

// Private page: kept out of search results.
export const metadata: Metadata = {
  title: 'Track Order',
  robots: { index: false, follow: false },
};

export default function TrackPage() {
  return <TrackOrderView />;
}
