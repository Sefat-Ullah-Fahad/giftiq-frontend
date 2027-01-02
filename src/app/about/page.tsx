import type { Metadata } from 'next';
import { socialMetadata } from '@/lib/seo';
import { AboutView } from '@/components/views/StaticViews';

const title = 'About Us & FAQ';
const description =
  'About Giftiq, how custom gift boxes work, delivery across Bangladesh and cash on delivery, plus answers to common questions.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/about' },
  ...socialMetadata({ title, description, path: '/about' }),
};

export default function AboutPage() {
  return <AboutView />;
}
