import type { Metadata } from 'next';
import { socialMetadata } from '@/lib/seo';

const title = 'Build Your Own Gift Box';
const description =
  'Make your own gift box online: pick the box, wrapping paper, ribbon and bow, fill it with gifts and add a message card. Delivery across Bangladesh, cash on delivery.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/builder' },
  ...socialMetadata({ title, description, path: '/builder' }),
};

export default function BuilderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
