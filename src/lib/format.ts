import {
  CatalogSnapshot,
  GiftBoxConfig,
  Product,
  ProductVariant,
  SelectedProductItem,
} from '../types';

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳\u00A0${safe.toLocaleString('en-US')}`;
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function findProductAndVariant(
  products: Product[],
  productId: string,
  variantId: string
): { product: Product | undefined; variant: ProductVariant | undefined } {
  if (!Array.isArray(products)) return { product: undefined, variant: undefined };
  const product = products.find((p) => p.id === productId);
  if (!product || !Array.isArray(product.variants) || product.variants.length === 0) {
    return { product: undefined, variant: undefined };
  }
  const variant = product.variants.find((v) => v.id === variantId) || product.variants[0];
  return { product, variant };
}

export interface GiftBoxPriceBreakdown {
  boxPrice: number;
  wrappingPrice: number;
  ribbonPrice: number;
  bowPrice: number;
  productsTotal: number;
  cardPrice: number;
  packagingTotal: number;
  subtotal: number;
  itemCount: number;
  packagingCount: number;
}

export function calculateGiftBoxPrice(
  config: GiftBoxConfig,
  catalog: CatalogSnapshot
): GiftBoxPriceBreakdown {
  const safeBoxes = Array.isArray(catalog?.boxes) ? catalog.boxes : [];
  const safePapers = Array.isArray(catalog?.wrappingPapers) ? catalog.wrappingPapers : [];
  const safeRibbons = Array.isArray(catalog?.ribbonTypes) ? catalog.ribbonTypes : [];
  const safeBows = Array.isArray(catalog?.bowStyles) ? catalog.bowStyles : [];
  const safeCards = Array.isArray(catalog?.cardDesigns) ? catalog.cardDesigns : [];

  const box = safeBoxes.find((b) => b.id === config?.boxId);
  const paper = safePapers.find((w) => w.id === config?.wrappingPaperId);
  const ribbon = safeRibbons.find((r) => r.id === config?.ribbonTypeId);
  const bow = safeBows.find((b) => b.id === config?.bowStyleId);
  const card = safeCards.find((c) => c.id === config?.messageCard?.designId);

  const boxPrice = box ? box.basePrice : 0;
  const wrappingPrice = paper ? paper.price : 0;
  const ribbonPrice = ribbon ? ribbon.price : 0;
  const bowPrice = bow ? bow.price : 0;

  let cardPrice = 0;
  if (card) {
    if (card.tier === 'basic') cardPrice = catalog.settings?.basicCardPrice ?? 0;
    else if (card.tier === 'premium') cardPrice = card.price || catalog.settings?.premiumCardPrice || 0;
    else cardPrice = card.price || catalog.settings?.customCardPrice || 0;
  }

  const sumItems = (list?: SelectedProductItem[]) => {
    let total = 0;
    let count = 0;
    if (!Array.isArray(list)) return { total, count };
    for (const item of list) {
      if (!item) continue;
      const { variant } = findProductAndVariant(catalog.products, item.productId, item.variantId);
      if (variant) {
        const qty = Math.max(0, Number(item.quantity) || 0);
        total += variant.price * qty;
        count += qty;
      }
    }
    return { total, count };
  };

  const prodSum = sumItems(config?.selectedProducts);
  const packSum = sumItems(config?.packagingExtras);

  const subtotal =
    boxPrice +
    wrappingPrice +
    ribbonPrice +
    bowPrice +
    prodSum.total +
    cardPrice +
    packSum.total;

  return {
    boxPrice,
    wrappingPrice,
    ribbonPrice,
    bowPrice,
    productsTotal: prodSum.total,
    cardPrice,
    packagingTotal: packSum.total,
    subtotal,
    itemCount: prodSum.count,
    packagingCount: packSum.count,
  };
}

export function createEmptyGiftBox(id = 'box-draft'): GiftBoxConfig {
  return {
    id,
    boxId: null,
    wrappingPaperId: null,
    ribbonTypeId: null,
    ribbonColorId: null,
    bowStyleId: null,
    selectedProducts: [],
    packagingExtras: [],
    messageCard: {
      designId: null,
      message: '',
      toName: '',
      fromName: '',
      fontFamily: 'serif',
      fontSize: 'md',
      fontColor: '#231F20',
      alignment: 'center',
    },
  };
}

export const BANGLADESH_DIVISIONS: Record<string, string[]> = {
  Dhaka: ['Dhaka City', 'Gazipur', 'Narayanganj', 'Tangail', 'Narsingdi', 'Munshiganj', 'Manikganj', 'Faridpur'],
  Chattogram: ['Chattogram City', "Cox's Bazar", 'Cumilla', 'Feni', 'Noakhali', 'Brahmanbaria', 'Rangamati'],
  Rajshahi: ['Rajshahi City', 'Bogura', 'Pabna', 'Sirajganj', 'Naogaon', 'Natore'],
  Khulna: ['Khulna City', 'Jashore', 'Kushtia', 'Satkhira', 'Bagerhat'],
  Sylhet: ['Sylhet City', 'Moulvibazar', 'Habiganj', 'Sunamganj'],
  Rangpur: ['Rangpur City', 'Dinajpur', 'Thakurgaon', 'Gaibandha', 'Kurigram'],
  Barishal: ['Barishal City', 'Patuakhali', 'Bhola', 'Pirojpur'],
  Mymensingh: ['Mymensingh City', 'Jamalpur', 'Sherpur', 'Netrokona'],
};
