import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductDetailView } from '@/components/views/ProductDetailView';
import {
  breadcrumbJsonLd,
  getServerCatalog,
  getServerProductRating,
  jsonLdHtml,
  metaDescription,
  productJsonLd,
  socialMetadata,
} from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };

async function findProduct(slug: string) {
  const catalog = await getServerCatalog();
  if (!catalog) return { catalog: null, product: null };
  // Hidden products are not shown on the site, so their page is a 404 as well.
  const product = catalog.products.find((p) => p.slug === slug && p.isAvailable) || null;
  return { catalog, product };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const { product, catalog } = await findProduct(slug);
  if (!product) {
    return catalog ? { title: 'Product not found', robots: { index: false } } : {};
  }
  const category = catalog?.categories.find((c) => c.slug === product.category);
  const title = category ? `${product.name} – ${category.name}` : product.name;
  const description = metaDescription(
    product.description,
    `${product.name}: order online or add it to your own gift box. Delivery across Bangladesh, cash on delivery.`
  );
  const path = `/product/${product.slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    ...socialMetadata({ title, description, path, image: product.image, imageAlt: product.name }),
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const slug = decodeURIComponent((await params).slug);
  const { catalog, product } = await findProduct(slug);
  // When the backend could not be reached, the page still loads its data in the browser.
  if (catalog && !product) notFound();

  let structuredData: unknown[] = [];
  if (catalog && product) {
    const category = catalog.categories.find((c) => c.slug === product.category);
    const rating = await getServerProductRating(product.slug);
    structuredData = [
      productJsonLd(product, category?.name, rating),
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Products', path: '/products' },
        ...(category
          ? [{ name: category.name, path: `/products?category=${encodeURIComponent(category.slug)}` }]
          : []),
        { name: product.name, path: `/product/${product.slug}` },
      ]),
    ];
  }

  return (
    <>
      {structuredData.map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(data)} />
      ))}
      <ProductDetailView slug={slug} />
    </>
  );
}
