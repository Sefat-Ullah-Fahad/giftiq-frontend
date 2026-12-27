import type {
  CatalogSnapshot,
  DimensionsCm,
  GiftBoxConfig,
  GiftBoxItem,
  Product,
  ProductVariant,
  SelectedProductItem,
} from '@/types';
import { findProductAndVariant } from '@/lib/format';

export type CapacityStatus = 'normal' | 'warning' | 'almost-full' | 'full';

export type CapacityErrorCode =
  | 'no-box'
  | 'box-unavailable'
  | 'product-unavailable'
  | 'incompatible-box'
  | 'dimension-exceeded'
  | 'out-of-stock'
  | 'capacity-exceeded'
  | 'weight-exceeded';

export interface ResolvedBoxSpecs {
  internalDimensions: DimensionsCm;
  maxWeightKg: number;
  maxWeightGrams: number;
  maxCapacityUnits: number;
  boxType: 'Rigid' | 'Corrugated' | 'Magnetic' | 'Custom';
}

export interface ResolvedVariantSpecs {
  dimensionsCm: DimensionsCm;
  weightGrams: number;
  packingUnits: number;
  rotationAllowed: boolean;
  compatibleBoxIds: string[];
  isInternalPackaging: boolean;
}

export interface PackedItemBreakdown {
  bucket: 'selectedProducts' | 'packagingExtras';
  product: Product;
  variant: ProductVariant;
  quantity: number;
  unitPackingUnits: number;
  totalPackingUnits: number;
  unitWeightGrams: number;
  totalWeightGrams: number;
  dimensionsCm: DimensionsCm;
  compatible: boolean;
  fitReason?: string;
  errorCode?: CapacityErrorCode;
}

export interface CapacitySummary {
  box: GiftBoxItem | null;
  boxSpecs: ResolvedBoxSpecs | null;
  maxCapacityUnits: number;
  usedCapacityUnits: number;
  remainingCapacityUnits: number;
  capacityPercent: number;
  maxWeightGrams: number;
  usedWeightGrams: number;
  remainingWeightGrams: number;
  weightPercent: number;
  effectivePercent: number;
  status: CapacityStatus;
  statusLabel: string;
  statusMessage: string;
  itemCount: number;
  packagingCount: number;
  items: PackedItemBreakdown[];
  incompatibleItems: PackedItemBreakdown[];
}

export interface AddValidationResult {
  ok: boolean;
  errorCode?: CapacityErrorCode;
  message?: string;
  requiredUnits?: number;
  availableUnits?: number;
  requiredWeightGrams?: number;
  availableWeightGrams?: number;
  boxName?: string;
  boxId?: string | null;
  productName?: string;
  variantLabel?: string;
}

export interface BoxUpgradeOption {
  box: GiftBoxItem;
  specs: ResolvedBoxSpecs;
  additionalPrice: number;
  allItemsCompatible: boolean;
  incompatibleCount: number;
  extraUnits: number;
  extraWeightKg: number;
  wouldFitPending: boolean;
}

export interface SmartSuggestionItem {
  product: Product;
  variant: ProductVariant;
  packingUnits: number;
  weightGrams: number;
}

export interface CapacityValidationFailureLog {
  id: string;
  timestamp: string;
  boxId: string | null;
  boxName: string;
  productId: string;
  productName: string;
  variantLabel: string;
  reason: CapacityErrorCode;
  message: string;
}

export interface CapacityReport {
  popularBoxes: Array<{ boxId: string; boxName: string; dimensions: string; count: number }>;
  avgCapacityUsagePercent: number;
  avgProductsPerBox: number;
  topProducts: Array<{ productId: string; productName: string; quantity: number }>;
  commonFailures: Array<{ reason: CapacityErrorCode; label: string; count: number }>;
  totalFailureEvents: number;
}

export function formatWeight(grams: number): string {
  const safe = Math.max(0, Math.round(grams));
  if (safe >= 1000) {
    const kg = safe / 1000;
    return `${Number.isInteger(kg) ? kg : kg.toFixed(2).replace(/0$/, '')} kg`;
  }
  return `${safe} g`;
}

export function formatDimsCm(d: DimensionsCm): string {
  return `${d.length} × ${d.width} × ${d.height} cm`;
}

/**
 * Default physical specs for our 7 studio boxes (only used if a box record
 * has not yet been customized by an admin — admin values always take precedence).
 */
const DEFAULT_BOX_SPECS: Record<string, ResolvedBoxSpecs> = {
  'box-3.5x3.5x1.5-kraft': {
    internalDimensions: { length: 8.5, width: 8.5, height: 3.5 },
    maxWeightKg: 0.35,
    maxWeightGrams: 350,
    maxCapacityUnits: 4,
    boxType: 'Corrugated',
  },
  'box-3.5x3.5x1.5-white': {
    internalDimensions: { length: 8.5, width: 8.5, height: 3.5 },
    maxWeightKg: 0.35,
    maxWeightGrams: 350,
    maxCapacityUnits: 4,
    boxType: 'Rigid',
  },
  'box-3.5x3.5x1.5-premium': {
    internalDimensions: { length: 9.5, width: 9.5, height: 4 },
    maxWeightKg: 0.45,
    maxWeightGrams: 450,
    maxCapacityUnits: 6,
    boxType: 'Rigid',
  },
  'box-4x4x2-white': {
    internalDimensions: { length: 10, width: 10, height: 5 },
    maxWeightKg: 0.5,
    maxWeightGrams: 500,
    maxCapacityUnits: 8,
    boxType: 'Rigid',
  },
  'box-8.5x5.5x3-kraft': {
    internalDimensions: { length: 21, width: 13.5, height: 7.5 },
    maxWeightKg: 1.5,
    maxWeightGrams: 1500,
    maxCapacityUnits: 16,
    boxType: 'Corrugated',
  },
  'box-10x8x2-kraft': {
    internalDimensions: { length: 25, width: 20, height: 5 },
    maxWeightKg: 2.0,
    maxWeightGrams: 2000,
    maxCapacityUnits: 20,
    boxType: 'Corrugated',
  },
  'box-combo-stack-premium': {
    internalDimensions: { length: 32, width: 25, height: 11 },
    maxWeightKg: 4.0,
    maxWeightGrams: 4000,
    maxCapacityUnits: 35,
    boxType: 'Custom',
  },
};

function parseDimsFromText(text?: string | null): DimensionsCm | null {
  if (typeof text !== 'string' || !text.trim()) return null;
  const nums = text.match(/[\d.]+/g);
  if (!nums || nums.length < 3) return null;
  // Assume inches when parsed from legacy shortDimensions like "8.5/5.5/3"
  const [l, w, h] = nums.slice(-3).map((n) => Number(n));
  if (!Number.isFinite(l) || !Number.isFinite(w) || !Number.isFinite(h)) return null;
  return {
    length: Math.max(4, Math.round(l * 2.54 * 10) / 10),
    width: Math.max(4, Math.round(w * 2.54 * 10) / 10),
    height: Math.max(2, Math.round(h * 2.54 * 10) / 10),
  };
}

export function getBoxPhysicalSpecs(box: GiftBoxItem): ResolvedBoxSpecs {
  const fallback = DEFAULT_BOX_SPECS[box?.id];
  const parsed =
    fallback?.internalDimensions ??
    parseDimsFromText(box?.shortDimensions || box?.dimensions) ??
    { length: 18, width: 14, height: 7 };
  const safeMaxItems = Number.isFinite(Number(box?.maxItems)) && Number(box?.maxItems) > 0 ? Number(box.maxItems) : 6;
  const internalDimensions: DimensionsCm = {
    length: Math.max(1, Number(box?.internalDimensions?.length ?? parsed.length) || parsed.length),
    width: Math.max(1, Number(box?.internalDimensions?.width ?? parsed.width) || parsed.width),
    height: Math.max(1, Number(box?.internalDimensions?.height ?? parsed.height) || parsed.height),
  };
  const maxWeightKg = Math.max(
    0.1,
    Number(box?.maxWeightKg ?? fallback?.maxWeightKg ?? Math.max(0.5, safeMaxItems * 0.18)) || 0.5
  );
  const maxCapacityUnits = Math.max(
    1,
    Math.round(Number(box?.maxCapacityUnits ?? fallback?.maxCapacityUnits ?? Math.max(4, safeMaxItems * 2)) || 6)
  );

  return {
    internalDimensions,
    maxWeightKg,
    maxWeightGrams: Math.round(maxWeightKg * 1000),
    maxCapacityUnits,
    boxType: box?.boxType ?? fallback?.boxType ?? 'Rigid',
  };
}

const EXTERNAL_PACKAGING_KEYWORDS = ['tag', 'sticker', 'seal', 'ribbon', 'wrap', 'bow', 'label', 'card', 'sleeve'];
const INTERNAL_PACKAGING_KEYWORDS = ['tissue', 'crinkle', 'shred', 'filler', 'cushion', 'bubble', 'paper-bed', 'confetti', 'foam'];

export function isProductInternalPackaging(product: Product): boolean {
  if (typeof product.isInternalPackaging === 'boolean') return product.isInternalPackaging;
  if (product.category !== 'packaging') return true;
  const hay = `${product.id} ${product.name} ${product.subcategory || ''}`.toLowerCase();
  if (INTERNAL_PACKAGING_KEYWORDS.some((k) => hay.includes(k))) return true;
  if (EXTERNAL_PACKAGING_KEYWORDS.some((k) => hay.includes(k))) return false;
  return false;
}

function inferDefaultProductSpecs(product: Product, variantLabel: string): Omit<ResolvedVariantSpecs, 'isInternalPackaging'> {
  const hay = `${product.id} ${product.name} ${variantLabel} ${product.subcategory || ''}`.toLowerCase();

  // Exact spec matches matching the store catalog examples
  if (product.id === 'dm-small' || (hay.includes('dairy milk') && hay.includes('small'))) {
    return { dimensionsCm: { length: 8, width: 4, height: 1 }, weightGrams: 25, packingUnits: 1, rotationAllowed: true, compatibleBoxIds: ['all'] };
  }
  if (product.id === 'dm-medium' || (hay.includes('dairy milk') && hay.includes('medium'))) {
    return { dimensionsCm: { length: 12, width: 6, height: 2 }, weightGrams: 50, packingUnits: 2, rotationAllowed: true, compatibleBoxIds: ['all'] };
  }
  if (product.id === 'dm-large' || (hay.includes('dairy milk') && hay.includes('large'))) {
    return { dimensionsCm: { length: 18, width: 8, height: 3 }, weightGrams: 100, packingUnits: 3, rotationAllowed: true, compatibleBoxIds: ['all'] };
  }
  if (hay.includes('silk') && hay.includes('150g')) {
    return { dimensionsCm: { length: 18, width: 8, height: 2.5 }, weightGrams: 150, packingUnits: 3, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('ferrero') && (hay.includes('8pc') || hay.includes('8-piece') || hay.includes('8 piece'))) {
    return { dimensionsCm: { length: 16, width: 9, height: 4 }, weightGrams: 130, packingUnits: 4, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('ferrero') && (hay.includes('5pc') || hay.includes('5-piece') || hay.includes('5 piece'))) {
    return { dimensionsCm: { length: 13, width: 6, height: 3.5 }, weightGrams: 80, packingUnits: 3, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('perfume') && (hay.includes('mini') || hay.includes('travel') || hay.includes('10ml') || hay.includes('15ml'))) {
    return { dimensionsCm: { length: 4, width: 3, height: 8 }, weightGrams: 80, packingUnits: 4, rotationAllowed: false, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('perfume') || hay.includes('mist') || hay.includes('spray')) {
    return { dimensionsCm: { length: 6, width: 4, height: 12 }, weightGrams: 180, packingUnits: 5, rotationAllowed: false, compatibleBoxIds: ['box-combo-stack-premium'] };
  }
  if (hay.includes('mug') || hay.includes('tumbler') || hay.includes('bottle')) {
    return { dimensionsCm: { length: 10, width: 10, height: 10 }, weightGrams: 300, packingUnits: 5, rotationAllowed: false, compatibleBoxIds: ['box-combo-stack-premium'] };
  }
  if (hay.includes('photo frame') || hay.includes('frame')) {
    return { dimensionsCm: { length: 18, width: 13, height: 2.5 }, weightGrams: 260, packingUnits: 5, rotationAllowed: true, compatibleBoxIds: ['box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('candle')) {
    return { dimensionsCm: { length: 7.5, width: 7.5, height: 8.5 }, weightGrams: 240, packingUnits: 4, rotationAllowed: false, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('bouquet') || hay.includes('vase') || hay.includes('plush')) {
    return { dimensionsCm: { length: 18, width: 12, height: 7 }, weightGrams: 160, packingUnits: 5, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (product.id === 'men-cap' || hay.includes(' cap')) {
    return { dimensionsCm: { length: 16, width: 12, height: 5 }, weightGrams: 95, packingUnits: 4, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('coin purse') || hay.includes('card holder')) {
    return { dimensionsCm: { length: 8, width: 7, height: 1.8 }, weightGrams: 40, packingUnits: 1, rotationAllowed: true, compatibleBoxIds: ['all'] };
  }
  if (hay.includes('wallet') || hay.includes('money bag') || hay.includes('purse') || hay.includes('clutch')) {
    return { dimensionsCm: { length: 11, width: 8.5, height: 2 }, weightGrams: 85, packingUnits: 2, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('journal') || hay.includes('notebook') || hay.includes('album') || hay.includes('diary') || hay.includes('planner')) {
    return { dimensionsCm: { length: 20, width: 14, height: 2 }, weightGrams: 260, packingUnits: 4, rotationAllowed: true, compatibleBoxIds: ['box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('earring') || hay.includes('ring') || hay.includes('stud') || hay.includes('charm') || hay.includes('keychain') || hay.includes('pendant') || hay.includes('bracelet') || hay.includes('anklet')) {
    return { dimensionsCm: { length: 8, width: 7, height: 1.5 }, weightGrams: 28, packingUnits: 1, rotationAllowed: true, compatibleBoxIds: ['all'] };
  }
  if (hay.includes('lip') || hay.includes('balm') || hay.includes('gloss') || hay.includes('tint') || hay.includes('scrunchie') || hay.includes('clip')) {
    return { dimensionsCm: { length: 7, width: 2.5, height: 2.5 }, weightGrams: 35, packingUnits: 1, rotationAllowed: true, compatibleBoxIds: ['all'] };
  }
  if (hay.includes('sheet mask') || hay.includes('face mask')) {
    return { dimensionsCm: { length: 15, width: 11, height: 0.6 }, weightGrams: 35, packingUnits: 1, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('lotion') || hay.includes('cream') || hay.includes('serum') || hay.includes('body wash')) {
    return { dimensionsCm: { length: 13, width: 5, height: 4 }, weightGrams: 120, packingUnits: 3, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('pen') || hay.includes('pencil') || hay.includes('washi') || hay.includes('sticky')) {
    return { dimensionsCm: { length: 14, width: 3, height: 1.5 }, weightGrams: 35, packingUnits: 1, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('cookie') || hay.includes('tin') || hay.includes('jar') || hay.includes('pouch') || hay.includes('pack of 12')) {
    return { dimensionsCm: { length: 12, width: 9, height: 4 }, weightGrams: 150, packingUnits: 3, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (hay.includes('single') || hay.includes('mini') || hay.includes('small') || hay.includes('2 finger') || hay.includes('1 piece')) {
    return { dimensionsCm: { length: 7, width: 4, height: 1.8 }, weightGrams: 28, packingUnits: 1, rotationAllowed: true, compatibleBoxIds: ['all'] };
  }
  if (product.category === 'chocolates') {
    const isLarge = hay.includes('large') || hay.includes('100g') || hay.includes('120g') || hay.includes('150g') || hay.includes('8-bar');
    return {
      dimensionsCm: isLarge ? { length: 16, width: 7, height: 2.2 } : { length: 11, width: 5, height: 1.8 },
      weightGrams: isLarge ? 110 : 50,
      packingUnits: isLarge ? 3 : 2,
      rotationAllowed: true,
      compatibleBoxIds: ['all'],
    };
  }
  if (product.category === 'flowers') {
    return { dimensionsCm: { length: 12, width: 6, height: 4 }, weightGrams: 45, packingUnits: 2, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (product.category === 'birthday') {
    return { dimensionsCm: { length: 11, width: 8, height: 3 }, weightGrams: 55, packingUnits: 2, rotationAllowed: true, compatibleBoxIds: ['box-8.5x5.5x3-kraft', 'box-10x8x2-kraft', 'box-combo-stack-premium'] };
  }
  if (product.category === 'packaging') {
    const internal = INTERNAL_PACKAGING_KEYWORDS.some((k) => hay.includes(k));
    return {
      dimensionsCm: { length: 8, width: 6, height: internal ? 2 : 0.4 },
      weightGrams: internal ? 30 : 12,
      packingUnits: internal ? 1 : 0,
      rotationAllowed: true,
      compatibleBoxIds: ['all'],
    };
  }

  return {
    dimensionsCm: { length: 9, width: 6, height: 3 },
    weightGrams: 65,
    packingUnits: 2,
    rotationAllowed: true,
    compatibleBoxIds: ['all'],
  };
}

export function getVariantPhysicalSpecs(product: Product, variant?: ProductVariant | null): ResolvedVariantSpecs {
  const internal = isProductInternalPackaging(product);
  const inferred = inferDefaultProductSpecs(product, variant?.label || '');

  const dims = variant?.dimensionsCm ?? product?.dimensionsCm ?? inferred.dimensionsCm;
  const rawWeight = Number(variant?.weightGrams ?? product?.weightGrams ?? inferred.weightGrams);
  const weightGrams = Math.max(0, Math.round(Number.isFinite(rawWeight) ? rawWeight : inferred.weightGrams));
  const rawUnits = Number(variant?.packingUnits ?? product?.packingUnits ?? inferred.packingUnits);
  const safeUnits = Number.isFinite(rawUnits) ? rawUnits : inferred.packingUnits;
  const packingUnits = internal ? Math.max(0, Math.round(safeUnits)) : 0;
  const rotationAllowed = Boolean(variant?.rotationAllowed ?? product?.rotationAllowed ?? inferred.rotationAllowed);

  const compat =
    Array.isArray(variant?.compatibleBoxIds) && variant.compatibleBoxIds.length > 0
      ? variant.compatibleBoxIds
      : Array.isArray(product?.compatibleBoxIds) && product.compatibleBoxIds.length > 0
      ? product.compatibleBoxIds
      : inferred.compatibleBoxIds;

  return {
    dimensionsCm: {
      length: Math.max(0.1, Number(dims?.length) || inferred.dimensionsCm.length),
      width: Math.max(0.1, Number(dims?.width) || inferred.dimensionsCm.width),
      height: Math.max(0.1, Number(dims?.height) || inferred.dimensionsCm.height),
    },
    weightGrams,
    packingUnits,
    rotationAllowed,
    compatibleBoxIds: compat,
    isInternalPackaging: internal,
  };
}

/**
 * Real 3D orientation check (never volume-only).
 * - When rotationAllowed is true, tests all 6 axis-aligned permutations.
 * - When rotationAllowed is false, keeps product height upright and checks 0° / 90° horizontal turns.
 */
export function checkPhysicalDimensionFit(
  item: DimensionsCm,
  box: DimensionsCm,
  rotationAllowed: boolean
): boolean {
  const eps = 0.05; // tiny tolerance for floating point values
  if (!rotationAllowed) {
    const uprightA = item.length <= box.length + eps && item.width <= box.width + eps && item.height <= box.height + eps;
    const uprightB = item.width <= box.length + eps && item.length <= box.width + eps && item.height <= box.height + eps;
    return uprightA || uprightB;
  }

  const perms: Array<[number, number, number]> = [
    [item.length, item.width, item.height],
    [item.length, item.height, item.width],
    [item.width, item.length, item.height],
    [item.width, item.height, item.length],
    [item.height, item.length, item.width],
    [item.height, item.width, item.length],
  ];

  return perms.some(
    ([l, w, h]) => l <= box.length + eps && w <= box.width + eps && h <= box.height + eps
  );
}

export function checkVariantBoxCompatibility(
  product: Product,
  variant: ProductVariant,
  box: GiftBoxItem
): { compatible: boolean; errorCode?: CapacityErrorCode; reason?: string } {
  const specs = getVariantPhysicalSpecs(product, variant);
  const boxSpecs = getBoxPhysicalSpecs(box);

  // External packaging items always fit (attached outside / flat card)
  if (!specs.isInternalPackaging) {
    return { compatible: true };
  }

  // 1. Explicit box compatibility allowlist (variant overrides product)
  if (!specs.compatibleBoxIds.includes('all') && !specs.compatibleBoxIds.includes(box.id)) {
    return {
      compatible: false,
      errorCode: 'incompatible-box',
      reason: `Not compatible with ${box.name}. Choose a larger box size.`,
    };
  }

  // 2. Physical 3D dimension & orientation check against internal box dimensions
  const fits = checkPhysicalDimensionFit(
    specs.dimensionsCm,
    boxSpecs.internalDimensions,
    specs.rotationAllowed
  );
  if (!fits) {
    return {
      compatible: false,
      errorCode: 'dimension-exceeded',
      reason: `Too large physically (${formatDimsCm(specs.dimensionsCm)}) for ${box.name} (${formatDimsCm(boxSpecs.internalDimensions)} internal).`,
    };
  }

  return { compatible: true };
}

export function getCapacityStatus(percent: number): {
  status: CapacityStatus;
  statusLabel: string;
  statusMessage: string;
} {
  if (percent >= 100) {
    return {
      status: 'full',
      statusLabel: 'Box Full',
      statusMessage: 'Your gift box is full.',
    };
  }
  if (percent >= 90) {
    return {
      status: 'almost-full',
      statusLabel: 'Almost Full',
      statusMessage: 'Only a little space remaining.',
    };
  }
  if (percent >= 70) {
    return {
      status: 'warning',
      statusLabel: 'Getting Full',
      statusMessage: 'Your gift box is getting full.',
    };
  }
  return {
    status: 'normal',
    statusLabel: 'Space Available',
    statusMessage: 'Plenty of space available.',
  };
}

export function calculateBoxCapacity(
  config: GiftBoxConfig,
  catalog: CatalogSnapshot
): CapacitySummary {
  const safeBoxes = Array.isArray(catalog?.boxes) ? catalog.boxes : [];
  const safeProducts = Array.isArray(catalog?.products) ? catalog.products : [];
  const box = safeBoxes.find((b) => b.id === config?.boxId) || null;
  const boxSpecs = box ? getBoxPhysicalSpecs(box) : null;

  const items: PackedItemBreakdown[] = [];
  let usedCapacityUnits = 0;
  let usedWeightGrams = 0;
  let itemCount = 0;
  let packagingCount = 0;

  const processBucket = (bucket: 'selectedProducts' | 'packagingExtras', list?: SelectedProductItem[]) => {
    if (!Array.isArray(list)) return;
    for (const sel of list) {
      if (!sel) continue;
      const { product, variant } = findProductAndVariant(safeProducts, sel.productId, sel.variantId);
      if (!product || !variant) continue;
      const qty = Math.max(0, Math.round(Number(sel.quantity) || 0));
      if (qty <= 0) continue;

      const specs = getVariantPhysicalSpecs(product, variant);
      const unitPackingUnits = specs.packingUnits;
      const totalPackingUnits = unitPackingUnits * qty;
      const unitWeightGrams = specs.weightGrams;
      const totalWeightGrams = unitWeightGrams * qty;

      const compat = box
        ? checkVariantBoxCompatibility(product, variant, box)
        : { compatible: true };

      usedCapacityUnits += totalPackingUnits;
      usedWeightGrams += totalWeightGrams;
      if (bucket === 'selectedProducts') itemCount += qty;
      else packagingCount += qty;

      items.push({
        bucket,
        product,
        variant,
        quantity: qty,
        unitPackingUnits,
        totalPackingUnits,
        unitWeightGrams,
        totalWeightGrams,
        dimensionsCm: specs.dimensionsCm,
        compatible: compat.compatible,
        fitReason: compat.reason,
        errorCode: compat.errorCode,
      });
    }
  };

  processBucket('selectedProducts', config?.selectedProducts);
  processBucket('packagingExtras', config?.packagingExtras);

  const maxCapacityUnits = boxSpecs?.maxCapacityUnits ?? 0;
  const maxWeightGrams = boxSpecs?.maxWeightGrams ?? 0;
  const remainingCapacityUnits = box ? Math.max(0, maxCapacityUnits - usedCapacityUnits) : 0;
  const remainingWeightGrams = box ? Math.max(0, maxWeightGrams - usedWeightGrams) : 0;

  const capacityPercent =
    maxCapacityUnits > 0 ? Math.min(100, Math.round((usedCapacityUnits / maxCapacityUnits) * 100)) : 0;
  const weightPercent =
    maxWeightGrams > 0 ? Math.min(100, Math.round((usedWeightGrams / maxWeightGrams) * 100)) : 0;
  const effectivePercent = Math.max(capacityPercent, weightPercent);

  const { status, statusLabel, statusMessage } = getCapacityStatus(effectivePercent);

  return {
    box,
    boxSpecs,
    maxCapacityUnits,
    usedCapacityUnits,
    remainingCapacityUnits,
    capacityPercent,
    maxWeightGrams,
    usedWeightGrams,
    remainingWeightGrams,
    weightPercent,
    effectivePercent,
    status,
    statusLabel,
    statusMessage,
    itemCount,
    packagingCount,
    items,
    incompatibleItems: items.filter((i) => !i.compatible),
  };
}

/**
 * Full 8-step validation sequence before adding/increasing a product variant inside the box.
 */
export function validateAddItem(
  config: GiftBoxConfig,
  catalog: CatalogSnapshot,
  bucket: 'selectedProducts' | 'packagingExtras',
  productId: string,
  variantId: string,
  delta: number
): AddValidationResult {
  if (delta <= 0) return { ok: true };

  // 1. Box selected & available
  const box = catalog.boxes.find((b) => b.id === config.boxId);
  if (!box) {
    return {
      ok: false,
      errorCode: 'no-box',
      message: 'Please select a gift box size first (Step 01).',
    };
  }
  if (!box.isAvailable || box.stock <= 0) {
    return {
      ok: false,
      errorCode: 'box-unavailable',
      boxId: box.id,
      boxName: box.name,
      message: `${box.name} is currently unavailable. Please choose another box.`,
    };
  }

  // 2. Product available
  const { product, variant } = findProductAndVariant(catalog.products, productId, variantId);
  if (!product || !variant || !product.isAvailable) {
    return {
      ok: false,
      errorCode: 'product-unavailable',
      boxId: box.id,
      boxName: box.name,
      message: 'This product is currently unavailable.',
    };
  }

  // 3. Compatibility & physical 3D dimension check
  const compat = checkVariantBoxCompatibility(product, variant, box);
  if (!compat.compatible) {
    return {
      ok: false,
      errorCode: compat.errorCode || 'incompatible-box',
      boxId: box.id,
      boxName: box.name,
      productName: product.name,
      variantLabel: variant.label,
      message: compat.reason || `${product.name} won't fit inside ${box.name}.`,
    };
  }

  // 4. Stock check
  const bucketList = Array.isArray(config?.[bucket]) ? config[bucket] : [];
  const existingQty =
    bucketList.find((i) => i.productId === product.id && i.variantId === variant.id)?.quantity ?? 0;
  const requestedTotalQty = existingQty + delta;
  if (requestedTotalQty > variant.stock) {
    return {
      ok: false,
      errorCode: 'out-of-stock',
      boxId: box.id,
      boxName: box.name,
      productName: product.name,
      variantLabel: variant.label,
      message:
        variant.stock <= 0
          ? `${product.name} (${variant.label}) is out of stock.`
          : `Only ${variant.stock} in stock for ${product.name} (${variant.label}).`,
    };
  }

  // 5–7. Capacity Units & Weight limits
  const summary = calculateBoxCapacity(config, catalog);
  const specs = getVariantPhysicalSpecs(product, variant);
  const additionalUnits = specs.packingUnits * delta;
  const additionalWeight = specs.weightGrams * delta;

  if (additionalUnits > 0 && summary.usedCapacityUnits + additionalUnits > summary.maxCapacityUnits) {
    return {
      ok: false,
      errorCode: 'capacity-exceeded',
      boxId: box.id,
      boxName: box.name,
      productName: product.name,
      variantLabel: variant.label,
      requiredUnits: additionalUnits,
      availableUnits: summary.remainingCapacityUnits,
      message: `Not enough space in your selected gift box. This item requires ${additionalUnits} unit${
        additionalUnits === 1 ? '' : 's'
      }, but only ${summary.remainingCapacityUnits} unit${
        summary.remainingCapacityUnits === 1 ? '' : 's'
      } ${summary.remainingCapacityUnits === 1 ? 'is' : 'are'} available.`,
    };
  }

  if (additionalWeight > 0 && summary.usedWeightGrams + additionalWeight > summary.maxWeightGrams) {
    return {
      ok: false,
      errorCode: 'weight-exceeded',
      boxId: box.id,
      boxName: box.name,
      productName: product.name,
      variantLabel: variant.label,
      requiredWeightGrams: additionalWeight,
      availableWeightGrams: summary.remainingWeightGrams,
      message: `Weight limit reached for ${box.name}. This item adds ${formatWeight(
        additionalWeight
      )}, but only ${formatWeight(summary.remainingWeightGrams)} remains.`,
    };
  }

  return { ok: true };
}

/**
 * Authoritative configuration validator used on checkout/order submission.
 * Never trusts frontend-computed snapshots.
 */
export function validateFullConfiguration(
  config: GiftBoxConfig,
  catalog: CatalogSnapshot
): { ok: boolean; errors: string[]; summary: CapacitySummary } {
  const errors: string[] = [];
  const summary = calculateBoxCapacity(config, catalog);

  if (!summary.box) {
    return { ok: false, errors: ['Gift box selection is required.'], summary };
  }
  if (!summary.box.isAvailable || summary.box.stock <= 0) {
    errors.push(`Selected box "${summary.box.name}" is out of stock.`);
  }

  for (const item of summary.items) {
    if (!item.product.isAvailable) {
      errors.push(`${item.product.name} is currently unavailable.`);
    }
    if (item.quantity > item.variant.stock) {
      errors.push(
        `${item.product.name} (${item.variant.label}) exceeds available stock (${item.variant.stock} left).`
      );
    }
    if (!item.compatible && item.fitReason) {
      errors.push(`${item.product.name} (${item.variant.label}): ${item.fitReason}`);
    }
  }

  if (summary.usedCapacityUnits > summary.maxCapacityUnits) {
    errors.push(
      `Total space used (${summary.usedCapacityUnits} units) exceeds ${summary.box.name} limit (${summary.maxCapacityUnits} units).`
    );
  }
  if (summary.usedWeightGrams > summary.maxWeightGrams) {
    errors.push(
      `Total weight (${formatWeight(summary.usedWeightGrams)}) exceeds ${summary.box.name} maximum (${formatWeight(
        summary.maxWeightGrams
      )}).`
    );
  }

  return { ok: errors.length === 0, errors, summary };
}

export function getUpgradeBoxes(
  config: GiftBoxConfig,
  catalog: CatalogSnapshot,
  pendingItem?: { productId: string; variantId: string; delta: number } | null
): BoxUpgradeOption[] {
  const currentBox = catalog.boxes.find((b) => b.id === config.boxId);
  const currentSpecs = currentBox ? getBoxPhysicalSpecs(currentBox) : null;
  const currentPrice = currentBox?.basePrice ?? 0;
  const currentCapacity = currentSpecs?.maxCapacityUnits ?? 0;
  const currentWeight = currentSpecs?.maxWeightGrams ?? 0;

  return catalog.boxes
    .filter((b) => b.isAvailable && b.stock > 0 && b.id !== config.boxId)
    .map((box) => {
      const specs = getBoxPhysicalSpecs(box);
      const testConfig: GiftBoxConfig = { ...config, boxId: box.id };
      const testSummary = calculateBoxCapacity(testConfig, catalog);
      const incompatibleCount = testSummary.incompatibleItems.length;

      let wouldFitPending = true;
      if (pendingItem) {
        const res = validateAddItem(
          testConfig,
          catalog,
          'selectedProducts',
          pendingItem.productId,
          pendingItem.variantId,
          pendingItem.delta
        );
        wouldFitPending = res.ok;
      }

      return {
        box,
        specs,
        additionalPrice: Math.max(0, box.basePrice - currentPrice),
        allItemsCompatible: incompatibleCount === 0,
        incompatibleCount,
        extraUnits: specs.maxCapacityUnits - currentCapacity,
        extraWeightKg: Math.round((specs.maxWeightKg - (currentSpecs?.maxWeightKg ?? 0)) * 100) / 100,
        wouldFitPending,
      };
    })
    .filter((opt) => {
      if (pendingItem) return opt.wouldFitPending || opt.specs.maxCapacityUnits > currentCapacity;
      return opt.specs.maxCapacityUnits > currentCapacity || opt.specs.maxWeightGrams > currentWeight;
    })
    .sort((a, b) => {
      if (a.wouldFitPending !== b.wouldFitPending) return a.wouldFitPending ? -1 : 1;
      return a.specs.maxCapacityUnits - b.specs.maxCapacityUnits;
    });
}

export function getSmartSuggestions(
  config: GiftBoxConfig,
  catalog: CatalogSnapshot,
  limit = 6
): SmartSuggestionItem[] {
  const summary = calculateBoxCapacity(config, catalog);
  if (!summary.box || summary.remainingCapacityUnits <= 0 || summary.remainingWeightGrams <= 0) {
    return [];
  }

  const alreadySelectedIds = new Set(config.selectedProducts.map((i) => i.productId));
  const candidates: SmartSuggestionItem[] = [];

  for (const product of catalog.products) {
    if (!product.isAvailable || product.category === 'packaging') continue;
    if (alreadySelectedIds.has(product.id)) continue;

    for (const variant of product.variants) {
      if (variant.stock <= 0) continue;
      const specs = getVariantPhysicalSpecs(product, variant);
      if (specs.packingUnits <= 0 || specs.packingUnits > summary.remainingCapacityUnits) continue;
      if (specs.weightGrams > summary.remainingWeightGrams) continue;
      const compat = checkVariantBoxCompatibility(product, variant, summary.box);
      if (!compat.compatible) continue;

      candidates.push({
        product,
        variant,
        packingUnits: specs.packingUnits,
        weightGrams: specs.weightGrams,
      });
      break;
    }
  }

  // Prefer items that use up the remaining space neatly & featured favorites
  return candidates
    .sort((a, b) => {
      const featDiff = Number(Boolean(b.product.isFeatured)) - Number(Boolean(a.product.isFeatured));
      if (featDiff !== 0) return featDiff;
      return a.packingUnits - b.packingUnits || a.variant.price - b.variant.price;
    })
    .slice(0, limit);
}

/**
 * Enriches catalog entries with explicit physical dimension/weight/packing fields
 * so Admin edits always operate on concrete numbers and legacy localStorage DBs stay compatible.
 */
export function enrichCatalogWithCapacitySpecs(catalog: CatalogSnapshot): CatalogSnapshot {
  const safeBoxes = Array.isArray(catalog?.boxes) ? catalog.boxes : [];
  const safeProducts = Array.isArray(catalog?.products) ? catalog.products : [];

  return {
    ...catalog,
    boxes: safeBoxes.map((box) => {
      const specs = getBoxPhysicalSpecs(box);
      return {
        ...box,
        internalDimensions: specs.internalDimensions,
        maxWeightKg: specs.maxWeightKg,
        maxCapacityUnits: specs.maxCapacityUnits,
        boxType: specs.boxType,
      };
    }),
    products: safeProducts.map((product) => {
      const internal = isProductInternalPackaging(product);
      const rawVariants =
        Array.isArray(product?.variants) && product.variants.length > 0
          ? product.variants
          : [
              {
                id: `${product?.id || 'prod'}-v1`,
                label: 'Standard',
                price: Number(product?.basePrice) || 100,
                stock: Number(product?.stock) || 10,
              },
            ];
      const baseSpecs = getVariantPhysicalSpecs(product, rawVariants[0]);
      return {
        ...product,
        isInternalPackaging: internal,
        dimensionsCm: product.dimensionsCm ?? baseSpecs.dimensionsCm,
        weightGrams: product.weightGrams ?? baseSpecs.weightGrams,
        packingUnits: product.packingUnits ?? baseSpecs.packingUnits,
        rotationAllowed: product.rotationAllowed ?? baseSpecs.rotationAllowed,
        compatibleBoxIds: product.compatibleBoxIds ?? baseSpecs.compatibleBoxIds,
        variants: rawVariants.map((v) => {
          const vSpecs = getVariantPhysicalSpecs(product, v);
          return {
            ...v,
            label: v?.label || 'Standard',
            dimensionsCm: v.dimensionsCm ?? vSpecs.dimensionsCm,
            weightGrams: v.weightGrams ?? vSpecs.weightGrams,
            packingUnits: v.packingUnits ?? vSpecs.packingUnits,
            rotationAllowed: v.rotationAllowed ?? vSpecs.rotationAllowed,
            compatibleBoxIds: v.compatibleBoxIds ?? vSpecs.compatibleBoxIds,
          };
        }),
      };
    }),
  };
}
