import type { MetadataRoute } from 'next';
import { absoluteUrl, getServerCatalog, getSiteUrl } from '@/lib/seo';

// Rebuilt at most once an hour, so new products appear without a deploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteUrl();
  const catalog = await getServerCatalog();

  const pages: MetadataRoute.Sitemap = [
    { url: `${site}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${site}/products`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${site}/ready-made`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${site}/builder`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${site}/about`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${site}/contact`, changeFrequency: 'yearly', priority: 0.3 },
  ];
  if (!catalog) return pages;

  const visible = catalog.products.filter((p) => p.isAvailable);
  const usedCategories = new Set(visible.map((p) => p.category));
  const categories: MetadataRoute.Sitemap = catalog.categories
    .filter((c) => c.isActive && usedCategories.has(c.slug))
    .map((c) => ({
      url: `${site}/products?category=${encodeURIComponent(c.slug)}`,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

  const products: MetadataRoute.Sitemap = visible.map((p) => {
    const image = absoluteUrl(p.image);
    return {
      url: `${site}/product/${encodeURIComponent(p.slug)}`,
      changeFrequency: 'weekly',
      priority: 0.8,
      ...(image ? { images: [image] } : {}),
    };
  });

  return [...pages, ...categories, ...products];
}
