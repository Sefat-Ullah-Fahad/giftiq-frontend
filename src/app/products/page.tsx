import type { Metadata } from 'next';
import { ProductsClient } from './ProductsClient';
import { getServerCatalog, metaDescription, socialMetadata } from '@/lib/seo';

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

const ALL_TITLE = 'Gift Items – Chocolates, Jewellery & More';
const ALL_DESCRIPTION =
  'Shop gift items one by one or add them to your own gift box. Delivery across Bangladesh, cash on delivery.';

// Each category gets its own title, description and canonical address (/products?category=…).
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const raw = (await searchParams).category;
  const slug = typeof raw === 'string' ? raw : undefined;
  const catalog = slug ? await getServerCatalog() : null;
  const category = slug ? catalog?.categories.find((c) => c.slug === slug && c.isActive) : undefined;

  if (!category) {
    return {
      title: ALL_TITLE,
      description: ALL_DESCRIPTION,
      alternates: { canonical: '/products' },
      ...socialMetadata({ title: ALL_TITLE, description: ALL_DESCRIPTION, path: '/products' }),
    };
  }
  const path = `/products?category=${encodeURIComponent(category.slug)}`;
  const title = `${category.name} Gifts`;
  const description = metaDescription(
    category.description,
    `${category.name} to send as a gift or to put in your own gift box. Delivery across Bangladesh, cash on delivery.`
  );
  return {
    title,
    description,
    alternates: { canonical: path },
    ...socialMetadata({ title, description, path, image: category.image }),
  };
}

export default function ProductsPage() {
  return <ProductsClient />;
}
