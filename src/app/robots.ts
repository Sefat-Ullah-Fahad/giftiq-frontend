import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/seo';

// Private pages (bag, checkout, account, admin, order tracking) are kept out of search results.
export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/account', '/cart', '/checkout', '/track'],
    },
    sitemap: `${site}/sitemap.xml`,
  };
}
