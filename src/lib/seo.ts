// Server-side SEO helpers: site URL, catalog for metadata / structured data, JSON-LD output.
// No 'use client' here: these run in Server Components, sitemap.ts and robots.ts.
import type { CatalogSnapshot, Product } from '@/types';

export const SITE_NAME = 'Giftiq';
export const DEFAULT_DESCRIPTION =
  'Build your own gift box: choose the box, wrapping paper, ribbon, gifts and a message card, or order a ready-made box. Delivery across Bangladesh, cash on delivery.';
/** Shared image for link previews (Facebook, WhatsApp, X) when a page has no image of its own. */
export const DEFAULT_OG_IMAGE = '/assets/aistudio/Gemini_Generated_Image__15__1efd3b79.jpeg';
export const LOGO_PATH = '/assets/aistudio/Gemini_Generated_Image__18_-Photoroom_cdb80805.png';

function cleanOrigin(value: string | undefined): string {
  const raw = value?.trim();
  if (!raw) return '';
  try {
    const url = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    return url.origin;
  } catch {
    return '';
  }
}

/**
 * Public address of the site, from env: NEXT_PUBLIC_SITE_URL (set this to your own domain),
 * else the production domain Vercel provides, else localhost for development.
 */
export function getSiteUrl(): string {
  return (
    cleanOrigin(process.env.NEXT_PUBLIC_SITE_URL) ||
    cleanOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    'http://localhost:3000'
  );
}

export function absoluteUrl(pathOrUrl: string | undefined | null): string | undefined {
  if (!pathOrUrl) return undefined;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${getSiteUrl()}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

function apiBase(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim() || '';
  return /^https?:\/\//i.test(raw) ? raw.replace(/\/+$/, '') : '';
}

/**
 * The public catalog, fetched on the server and cached for a minute.
 * Returns null when the backend cannot be reached: pages then load their data in the browser as before.
 */
export async function getServerCatalog(): Promise<CatalogSnapshot | null> {
  const base = apiBase();
  if (!base) return null;
  try {
    const res = await fetch(`${base}/api/catalog`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as CatalogSnapshot;
  } catch {
    return null;
  }
}

export interface ProductRating {
  ratingAvg: number;
  reviewCount: number;
}

/** Average of approved reviews for one product (0 / 0 when there are none or the call fails). */
export async function getServerProductRating(slug: string): Promise<ProductRating> {
  const base = apiBase();
  if (!base) return { ratingAvg: 0, reviewCount: 0 };
  try {
    const res = await fetch(`${base}/api/products/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ratingAvg: 0, reviewCount: 0 };
    const data = (await res.json()) as Partial<ProductRating>;
    return { ratingAvg: Number(data.ratingAvg) || 0, reviewCount: Number(data.reviewCount) || 0 };
  } catch {
    return { ratingAvg: 0, reviewCount: 0 };
  }
}

/** Shortens text for a meta description (about 155 characters, cut at a word). */
export function metaDescription(text: string | undefined, fallback = DEFAULT_DESCRIPTION): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  if (clean.length <= 155) return clean;
  const cut = clean.slice(0, 152);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 100 ? cut.lastIndexOf(' ') : 152)}…`;
}

/** JSON for a <script type="application/ld+json">, with "<" escaped so text cannot close the tag. */
export function jsonLdHtml(data: unknown): { __html: string } {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') };
}

export function productJsonLd(product: Product, categoryName: string | undefined, rating: ProductRating) {
  const url = absoluteUrl(`/product/${product.slug}`);
  const prices = product.variants.length ? product.variants.map((v) => v.price) : [product.basePrice];
  const inStock = product.variants.length
    ? product.variants.some((v) => v.stock > 0)
    : product.stock > 0;
  const availability = inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const brand = product.brand || product.company;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: metaDescription(product.description, product.name),
    image: product.image ? [absoluteUrl(product.image)] : undefined,
    sku: product.id,
    category: categoryName,
    brand: brand && !/^(no|non)[ -]?brand$/i.test(brand) ? { '@type': 'Brand', name: brand } : undefined,
    url,
    offers:
      low === high
        ? {
            '@type': 'Offer',
            url,
            priceCurrency: 'BDT',
            price: low,
            availability,
            itemCondition: 'https://schema.org/NewCondition',
          }
        : {
            '@type': 'AggregateOffer',
            url,
            priceCurrency: 'BDT',
            lowPrice: low,
            highPrice: high,
            offerCount: prices.length,
            availability,
          },
    // Only real, approved reviews: nothing is added when a product has none.
    aggregateRating:
      rating.reviewCount > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: rating.ratingAvg,
            reviewCount: rating.reviewCount,
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * Full Open Graph + Twitter card for one page. A page's openGraph replaces the layout's whole object,
 * so site name, type and image are repeated here.
 */
export function socialMetadata(opts: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  imageAlt?: string;
}) {
  const image = absoluteUrl(opts.image) || DEFAULT_OG_IMAGE;
  const fullTitle = `${opts.title} | ${SITE_NAME}`;
  return {
    openGraph: {
      type: 'website' as const,
      siteName: SITE_NAME,
      title: fullTitle,
      description: opts.description,
      url: opts.path,
      images: [{ url: image, alt: opts.imageAlt || opts.title }],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: fullTitle,
      description: opts.description,
      images: [image],
    },
  };
}
