import type { Metadata } from 'next';
import { HeroSlider } from '@/components/home/HeroSlider';
import { ReadyMadeShowcase } from '@/components/home/ReadyMadeShowcase';
import { CraftStepsSection } from '@/components/home/CraftStepsSection';
import { DEFAULT_DESCRIPTION, LOGO_PATH, SITE_NAME, absoluteUrl, getSiteUrl, jsonLdHtml } from '@/lib/seo';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default function HomePage() {
  const site = getSiteUrl();
  // Who we are, for search engines. Only facts that are true: name, address of the site, logo.
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${site}/#organization`,
      name: SITE_NAME,
      url: `${site}/`,
      logo: absoluteUrl(LOGO_PATH),
      description: DEFAULT_DESCRIPTION,
      areaServed: { '@type': 'Country', name: 'Bangladesh' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${site}/#website`,
      name: SITE_NAME,
      url: `${site}/`,
      inLanguage: ['en', 'bn'],
      publisher: { '@id': `${site}/#organization` },
    },
  ];

  return (
    <div className="w-full">
      {structuredData.map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(data)} />
      ))}
      <HeroSlider />
      <ReadyMadeShowcase />
      <CraftStepsSection />
    </div>
  );
}
