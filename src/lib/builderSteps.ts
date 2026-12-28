import type { CatalogSnapshot, CategoryBuilderRole, ProductCategory } from '@/types';

export type BuilderStepKind = 'box' | 'wrap' | 'ribbon' | 'products' | 'card';
export type BuilderBucket = 'selectedProducts' | 'packagingExtras';

export interface BuilderStepDef {
  num: number;
  kind: BuilderStepKind;
  label: string;
  short: string;
  required?: boolean;
  /** Category slug for product steps. */
  category?: string;
  /** Which part of the box config a product step fills. */
  bucket?: BuilderBucket;
  /** Only with includeDisabled: a fixed step the admin turned off (num is 0). */
  off?: boolean;
}

/** Optional fixed steps (wrap, ribbon, message card): each is on unless the admin turned it off. */
export function enabledFixedSteps(catalog: CatalogSnapshot | null) {
  const s = catalog?.settings;
  return {
    wrap: s?.builderWrapEnabled !== false,
    ribbon: s?.builderRibbonEnabled !== false,
    card: s?.builderCardEnabled !== false,
  };
}

type Tr = (en: string, bn: string) => string;

// Categories saved before builder roles existed keep working with their old fixed steps.
const LEGACY_ROLES: Record<string, CategoryBuilderRole> = {
  chocolates: 'gifts',
  fashion: 'gifts',
  flowers: 'gifts',
  packaging: 'extras',
};

export function builderRoleOf(category: ProductCategory): CategoryBuilderRole {
  return category.builderRole ?? LEGACY_ROLES[category.slug] ?? 'none';
}

/**
 * The builder's steps, built from the live catalog:
 * Box → Wrap → Ribbon → one step per "gifts" category → Message card → one step per "extras" category.
 * Category steps use the admin's category order and are left out while they have no available products.
 */
export function buildBuilderSteps(
  catalog: CatalogSnapshot | null,
  tr: Tr,
  opts: { includeDisabled?: boolean } = {}
): BuilderStepDef[] {
  const fixedOn = enabledFixedSteps(catalog);
  const categories = catalog
    ? [...catalog.categories]
        .filter((c) => c.isActive)
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
        .filter((c) => catalog.products.some((p) => p.category === c.slug && p.isAvailable))
    : [];
  const byRole = (role: CategoryBuilderRole) => categories.filter((c) => builderRoleOf(c) === role);

  const defs: Omit<BuilderStepDef, 'num'>[] = [
    { kind: 'box', label: tr('Select Gift Box', 'গিফট বক্স বেছে নিন'), short: tr('Box', 'বক্স'), required: true },
    { kind: 'wrap', label: tr('Wrapping Paper', 'র‍্যাপিং পেপার'), short: tr('Wrap', 'র‍্যাপিং'), off: !fixedOn.wrap },
    { kind: 'ribbon', label: tr('Ribbon & Bow', 'রিবন ও বো'), short: tr('Ribbon', 'রিবন'), off: !fixedOn.ribbon },
    ...byRole('gifts').map((c) => ({
      kind: 'products' as const,
      label: c.name,
      short: c.shortName || c.name,
      category: c.slug,
      bucket: 'selectedProducts' as const,
    })),
    { kind: 'card', label: tr('Message Card', 'মেসেজ কার্ড'), short: tr('Message', 'মেসেজ'), off: !fixedOn.card },
    ...byRole('extras').map((c) => ({
      kind: 'products' as const,
      label: c.name,
      short: c.shortName || c.name,
      category: c.slug,
      bucket: 'packagingExtras' as const,
    })),
  ];

  let n = 0;
  return defs
    .filter((d) => opts.includeDisabled || !d.off)
    .map((d) => (d.off ? { ...d, num: 0 } : { ...d, off: undefined, num: ++n }));
}

/** The step that sells products from this category, if the category is in the builder. */
export function findCategoryStep(steps: BuilderStepDef[], categorySlug: string): BuilderStepDef | undefined {
  return steps.find((s) => s.kind === 'products' && s.category === categorySlug);
}

/** Slugs of categories whose products go inside the box as gifts (used for suggestions). */
export function giftCategorySlugs(catalog: CatalogSnapshot): Set<string> {
  return new Set(catalog.categories.filter((c) => c.isActive && builderRoleOf(c) === 'gifts').map((c) => c.slug));
}
