import type { Metadata } from 'next';
import { socialMetadata } from '@/lib/seo';
import { ContactView } from '@/components/views/StaticViews';

const title = 'Contact Us';
const description =
  'Questions about a gift box or an order? Sign in and send us a message; our reply appears in your account.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/contact' },
  ...socialMetadata({ title, description, path: '/contact' }),
};

export default function ContactPage() {
  return <ContactView />;
}
