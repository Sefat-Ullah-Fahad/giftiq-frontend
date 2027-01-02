import type { Metadata } from 'next';
import { socialMetadata } from '@/lib/seo';
import { ReadyMadeView } from '@/components/views/ReadyMadeView';

const title = 'Ready-Made Gift Boxes';
const description =
  'Ready-packed gift boxes for birthdays and every occasion. Each box comes exactly as shown. Delivery across Bangladesh, cash on delivery.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/ready-made' },
  ...socialMetadata({ title, description, path: '/ready-made' }),
};

export default function ReadyMadePage() {
  return <ReadyMadeView />;
}
