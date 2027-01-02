'use client';

import React, { useEffect, useRef, useState } from 'react';
import { confirmDialog, type ConfirmOptions } from '@/components/ui/ConfirmDialog';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  ImageOff,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api, type ReadyMadePayload, type UploadFolder } from '@/lib/api';
import { formatBDT, slugify } from '@/lib/format';
import { isValidImageUrl } from '@/lib/safeUrl';
import { trackBusy } from '@/lib/busy';
import { buildBuilderSteps, builderRoleOf, type BuilderStepDef } from '@/lib/builderSteps';
import type {
  BowStyle,
  BoxColorKey,
  CardDesign,
  CatalogSnapshot,
  Coupon,
  DimensionsCm,
  GiftBoxItem,
  Product,
  ProductCategory,
  CategoryBuilderRole,
  ProductVariant,
  ReadyMadeBox,
  RibbonColor,
  RibbonType,
  SelectedProductItem,
  WrappingPaper,
} from '@/types';

interface PanelProps {
  catalog: CatalogSnapshot;
  refreshCatalog: () => Promise<void>;
  notify: (msg: string, tone?: 'default' | 'success' | 'error') => void;
  tr: (en: string, bn: string) => string;
}

type Notify = (msg: string, tone?: 'default' | 'success' | 'error') => void;

/**
 * Runs an admin mutation and surfaces any failure as an error toast instead of an
 * unhandled promise rejection. Returns true when the action succeeded.
 */
export async function runAdminAction(
  notify: Notify,
  fn: () => Promise<unknown>,
  okMsg?: string
): Promise<boolean> {
  try {
    await trackBusy(fn());
    if (okMsg) notify(okMsg, 'success');
    return true;
  } catch (err) {
    notify(err instanceof Error && err.message ? err.message : 'Something went wrong. Please try again.', 'error');
    return false;
  }
}

/**
 * Opens the site's confirmation dialog (not the browser's plain confirm box).
 * Deletes use the red "delete" style by default; pass options for other actions.
 */
export function confirmAction(message: string, options: Omit<ConfirmOptions, 'message'> = {}): Promise<boolean> {
  return confirmDialog({ variant: 'delete', ...options, message });
}

const INPUT_CLS =
  'w-full px-3 py-2 text-sm bg-white text-[#0F172A] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F172A]';
const LABEL_CLS = 'block text-xs font-medium text-[#475569] mb-1';
const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed';
const BTN_GHOST =
  'inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-[#475569] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer whitespace-nowrap';

function SubmitButton({
  saving,
  editing,
  editLabel,
  addLabel,
  tr,
}: {
  saving: boolean;
  editing: boolean;
  editLabel: string;
  addLabel: string;
  tr: (en: string, bn: string) => string;
}) {
  return (
    <button type="submit" disabled={saving} className={`${BTN_PRIMARY} h-[38px]`}>
      {saving ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : editing ? (
        <Check className="w-4 h-4" />
      ) : (
        <Plus className="w-4 h-4" />
      )}
      <span>{saving ? tr('Saving…', 'সেভ হচ্ছে…') : editing ? editLabel : addLabel}</span>
    </button>
  );
}

/** Parses an inline table edit; null means "empty/invalid — don't call the API". */
function parseInlineNumber(raw: string, integer = false): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return null;
  if (integer && !Number.isInteger(num)) return null;
  return num;
}

/**
 * Shared onBlur handler for inline price/stock cells (uncontrolled inputs).
 * Skips the request when the value is empty, invalid or unchanged, and restores
 * the saved value in the cell if the request fails.
 */
function commitInlineNumber(
  input: HTMLInputElement,
  current: number,
  save: (value: number) => Promise<boolean>,
  integer = false
) {
  const val = parseInlineNumber(input.value, integer);
  if (val === null) {
    input.value = String(current);
    return;
  }
  if (val === current) return;
  void save(val).then((ok) => {
    if (!ok) input.value = String(current);
  });
}

function validateRequiredImage(
  raw: string,
  tr: (en: string, bn: string) => string,
  notify: (msg: string, tone?: 'default' | 'success' | 'error') => void
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    notify(tr('Image URL is required.', 'ছবির লিংক দেওয়া বাধ্যতামূলক।'), 'error');
    return null;
  }
  if (!isValidImageUrl(trimmed)) {
    notify(
      tr(
        'Enter a valid image link starting with https://, http://, or /',
        'সঠিক ছবির লিংক দিন (https://, http://, অথবা / দিয়ে শুরু হতে হবে)।'
      ),
      'error'
    );
    return null;
  }
  return trimmed;
}

function ImageThumb({
  src,
  alt,
  fallbackColor,
  sizeClass = 'w-10 h-10',
}: {
  src?: string;
  alt: string;
  fallbackColor?: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const valid = Boolean(src && isValidImageUrl(src) && !failed);

  return (
    <div
      className={`${sizeClass} rounded-lg border border-[#E2E8F0] overflow-hidden shrink-0 flex items-center justify-center bg-[#F8FAFC]`}
      style={!valid && fallbackColor ? { backgroundColor: fallbackColor } : undefined}
    >
      {valid ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <ImageOff
          className="w-4 h-4 text-[#94A3B8]"
          aria-label={alt}
        />
      )}
    </div>
  );
}

function ImageUploadButton({
  folder,
  onUploaded,
  tr,
  compact = false,
}: {
  folder: UploadFolder;
  onUploaded: (url: string) => void;
  tr: (en: string, bn: string) => string;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const uploaded = await api.uploadImage(file, folder);
      onUploaded(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('Upload failed.', 'আপলোড ব্যর্থ হয়েছে।'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="shrink-0">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFile}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        title={tr('Upload JPG, PNG or WebP (max 5 MB)', 'JPG, PNG বা WebP আপলোড করুন (সর্বোচ্চ ৫ MB)')}
        className={`${BTN_GHOST} ${compact ? 'px-2 py-1.5 text-xs' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {uploading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Upload className="w-3.5 h-3.5" />
        )}
        {!compact && (uploading ? tr('Uploading…', 'আপলোড হচ্ছে…') : tr('Upload', 'আপলোড'))}
      </button>
      {error && <p className="mt-1 text-xs text-[#DC2626] max-w-[220px]">{error}</p>}
    </div>
  );
}

function ImageUrlField({
  label,
  value,
  onChange,
  tr,
  folder,
  required = true,
  className = '',
  placeholder = 'https://... or /assets/...',
}: {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  tr: (en: string, bn: string) => string;
  folder: UploadFolder;
  required?: boolean;
  className?: string;
  placeholder?: string;
}) {
  const trimmed = value.trim();
  const hasValue = trimmed.length > 0;
  const invalidFormat = hasValue && !isValidImageUrl(trimmed);

  return (
    <div className={className}>
      <label className={LABEL_CLS}>
        {label || tr('Image URL *', 'ছবির লিংক *')}
      </label>
      <div className="flex items-start gap-2">
        <ImageThumb src={trimmed} alt={tr('Preview', 'প্রিভিউ')} sizeClass="w-[38px] h-[38px]" />
        <input
          type="text"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={invalidFormat}
          className={`${INPUT_CLS} ${invalidFormat ? 'border-[#DC2626] focus:border-[#DC2626]' : ''}`}
        />
        <ImageUploadButton folder={folder} onUploaded={onChange} tr={tr} />
      </div>
      {invalidFormat && (
        <p className="mt-1 text-xs text-[#DC2626]">
          {tr(
            'Use a valid URL starting with https://, http://, or /',
            'https://, http://, অথবা / দিয়ে শুরু হওয়া সঠিক লিংক দিন।'
          )}
        </p>
      )}
    </div>
  );
}

interface VariantDraft {
  id: string;
  label: string;
  price: string;
  stock: string;
  sku: string;
  weightGrams: string;
}

interface ProductFormDraft {
  name: string;
  weight: string;
  company: string;
  subcategory: string;
  sku: string;
  price: string;
  stockQty: string;
  inStock: boolean;
  isFeatured: boolean;
  description: string;
  category: string;
  image: string;
  dimensionsText: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  weightGrams: string;
  packingUnits: string;
  rotationAllowed: boolean;
  isInternalPackaging: boolean;
  allBoxesCompatible: boolean;
  compatibleBoxIds: string[];
  accentColor: string;
  secondaryColor: string;
}

function createEmptyProductForm(defaultCategory: string): ProductFormDraft {
  return {
    name: '',
    weight: '',
    company: '',
    subcategory: '',
    sku: '',
    price: '',
    stockQty: '25',
    inStock: true,
    isFeatured: false,
    description: '',
    category: defaultCategory,
    image: '',
    dimensionsText: '',
    lengthCm: '',
    widthCm: '',
    heightCm: '',
    weightGrams: '',
    packingUnits: '',
    rotationAllowed: true,
    isInternalPackaging: false,
    allBoxesCompatible: true,
    compatibleBoxIds: [],
    accentColor: '#B86B77',
    secondaryColor: '#F4EDE7',
  };
}

function parsePositiveNumber(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return num;
}

export function ProductsPanel({
  catalog,
  refreshCatalog,
  notify,
  tr,
  selectedCategorySlug = null,
  onManageCategories,
}: PanelProps & {
  selectedCategorySlug?: string | null;
  onManageCategories?: () => void;
}) {
  const fallbackCategory = selectedCategorySlug || catalog.categories[0]?.slug || 'chocolates';
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState(selectedCategorySlug || 'all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [form, setForm] = useState<ProductFormDraft>(() =>
    createEmptyProductForm(fallbackCategory)
  );
  const [variantDrafts, setVariantDrafts] = useState<VariantDraft[]>([]);
  const [saving, setSaving] = useState(false);

  const lockedCategory = selectedCategorySlug
    ? catalog.categories.find((c) => c.slug === selectedCategorySlug) || null
    : null;

  const hasCategories = catalog.categories.length > 0;
  const firstCategorySlug = catalog.categories[0]?.slug || 'chocolates';

  useEffect(() => {
    setEditingId(null);
    setVariantDrafts([]);
    setShowAdvanced(false);
    setSearch('');
    const nextCat = selectedCategorySlug || firstCategorySlug;
    setCatFilter(selectedCategorySlug || 'all');
    setForm(createEmptyProductForm(nextCat));
  }, [selectedCategorySlug, hasCategories, firstCategorySlug]);

  const resetForm = () => {
    setEditingId(null);
    setVariantDrafts([]);
    setForm(createEmptyProductForm(selectedCategorySlug || catalog.categories[0]?.slug || 'chocolates'));
  };

  const startEdit = (p: Product) => {
    const compat = p.compatibleBoxIds || p.boxCompatibility || ['all'];
    const isAllBoxes = compat.length === 0 || compat.includes('all');
    const existingVariants = Array.isArray(p.variants) ? p.variants : [];
    const hasExtraDetails = Boolean(
      existingVariants.length > 1 ||
        p.dimensionsCm ||
        p.packingUnits !== undefined ||
        p.isInternalPackaging ||
        !isAllBoxes ||
        p.dimensions ||
        existingVariants[0]?.sku
    );

    setEditingId(p.id);
    setShowAdvanced(hasExtraDetails);
    setForm({
      name: p.name,
      weight: p.weight || existingVariants[0]?.label || '',
      company: p.company || p.brand || '',
      subcategory: p.subcategory || '',
      sku: existingVariants[0]?.sku || '',
      price: String(p.basePrice ?? existingVariants[0]?.price ?? 0),
      stockQty: String(p.stock ?? 0),
      inStock: p.inStock ?? p.isAvailable ?? p.stock > 0,
      isFeatured: Boolean(p.isFeatured),
      description: p.description || '',
      category: p.category,
      image: p.image || '',
      dimensionsText: p.dimensions || '',
      lengthCm: p.dimensionsCm?.length ? String(p.dimensionsCm.length) : '',
      widthCm: p.dimensionsCm?.width ? String(p.dimensionsCm.width) : '',
      heightCm: p.dimensionsCm?.height ? String(p.dimensionsCm.height) : '',
      weightGrams: p.weightGrams !== undefined ? String(p.weightGrams) : '',
      packingUnits: p.packingUnits !== undefined ? String(p.packingUnits) : '',
      rotationAllowed: p.rotationAllowed ?? true,
      isInternalPackaging: Boolean(p.isInternalPackaging),
      allBoxesCompatible: isAllBoxes,
      compatibleBoxIds: isAllBoxes ? [] : compat.filter((id) => id !== 'all'),
      accentColor: p.accentColor || '#B86B77',
      secondaryColor: p.secondaryColor || '#F4EDE7',
    });
    setVariantDrafts(
      existingVariants.length > 1
        ? existingVariants.map((v) => ({
            id: v.id,
            label: v.label,
            price: String(v.price),
            stock: String(v.stock),
            sku: v.sku || '',
            weightGrams: v.weightGrams !== undefined ? String(v.weightGrams) : '',
          }))
        : []
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleBoxCompatibility = (boxId: string) => {
    setForm((prev) => {
      const exists = prev.compatibleBoxIds.includes(boxId);
      const next = exists
        ? prev.compatibleBoxIds.filter((id) => id !== boxId)
        : [...prev.compatibleBoxIds, boxId];
      return {
        ...prev,
        allBoxesCompatible: false,
        compatibleBoxIds: next,
      };
    });
  };

  const addVariantRow = () => {
    setVariantDrafts((prev) => {
      if (prev.length === 0) {
        return [
          {
            id: `v-${Date.now()}-1`,
            label: form.weight.trim() || 'Standard',
            price: form.price || '0',
            stock: form.inStock ? form.stockQty || '10' : '0',
            sku: form.sku.trim(),
            weightGrams: form.weightGrams.trim(),
          },
          {
            id: `v-${Date.now()}-2`,
            label: '',
            price: form.price || '0',
            stock: form.inStock ? '10' : '0',
            sku: '',
            weightGrams: '',
          },
        ];
      }
      return [
        ...prev,
        {
          id: `v-${Date.now()}`,
          label: '',
          price: form.price || '0',
          stock: form.inStock ? '10' : '0',
          sku: '',
          weightGrams: '',
        },
      ];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const validImage = validateRequiredImage(form.image, tr, notify);
    if (!validImage) return;

    const lengthVal = parsePositiveNumber(form.lengthCm);
    const widthVal = parsePositiveNumber(form.widthCm);
    const heightVal = parsePositiveNumber(form.heightCm);
    const dimensionsCm: DimensionsCm | undefined =
      lengthVal && widthVal && heightVal
        ? { length: lengthVal, width: widthVal, height: heightVal }
        : undefined;

    const weightGrams = parsePositiveNumber(form.weightGrams);
    const packingUnits = parsePositiveNumber(form.packingUnits);
    const compatIds =
      form.allBoxesCompatible || form.compatibleBoxIds.length === 0
        ? ['all']
        : form.compatibleBoxIds;

    const numericPrice = Math.max(0, Number(form.price) || 0);
    const numericStock = form.inStock ? Math.max(0, Number(form.stockQty) || 0) : 0;

    let finalVariants: ProductVariant[];
    if (variantDrafts.length > 0) {
      const cleaned = variantDrafts.filter((v) => v.label.trim().length > 0);
      if (cleaned.length === 0) {
        notify(
          tr('Add a label for at least one variant.', 'কমপক্ষে একটি ভ্যারিয়েন্টের নাম দিন।'),
          'error'
        );
        return;
      }
      finalVariants = cleaned.map((v, idx) => ({
        id: v.id || `v-${Date.now()}-${idx}`,
        label: v.label.trim(),
        price: Math.max(0, Number(v.price) || 0),
        stock: form.inStock ? Math.max(0, Number(v.stock) || 0) : 0,
        sku: v.sku.trim() || undefined,
        weightGrams: parsePositiveNumber(v.weightGrams) ?? weightGrams,
        dimensionsCm,
        packingUnits,
        compatibleBoxIds: compatIds,
        rotationAllowed: form.rotationAllowed,
      }));
    } else {
      finalVariants = [
        {
          id: editingId
            ? catalog.products.find((x) => x.id === editingId)?.variants[0]?.id || `v-${Date.now()}`
            : `v-${Date.now()}`,
          label: form.weight.trim() || 'Standard',
          price: numericPrice,
          stock: numericStock,
          sku: form.sku.trim() || undefined,
          weightGrams,
          dimensionsCm,
          packingUnits,
          compatibleBoxIds: compatIds,
          rotationAllowed: form.rotationAllowed,
        },
      ];
    }

    const totalStock = form.inStock
      ? finalVariants.reduce((sum, v) => sum + v.stock, 0)
      : 0;
    const basePrice = finalVariants[0]?.price ?? numericPrice;

    // Empty strings (not undefined) so that clearing a field on edit actually clears it.
    const payload: Partial<Product> = {
      name: form.name.trim(),
      weight: form.weight.trim() || finalVariants[0]?.label || undefined,
      company: form.company.trim(),
      brand: form.company.trim(),
      subcategory: form.subcategory.trim() || form.company.trim() || '',
      category: form.category,
      description: form.description.trim(),
      image: validImage,
      basePrice,
      stock: totalStock,
      inStock: form.inStock,
      isFeatured: form.isFeatured,
      dimensions: form.dimensionsText.trim(),
      dimensionsCm,
      weightGrams,
      packingUnits,
      rotationAllowed: form.rotationAllowed,
      isInternalPackaging: form.isInternalPackaging,
      boxCompatibility: compatIds,
      compatibleBoxIds: compatIds,
      accentColor: form.accentColor || '#B86B77',
      secondaryColor: form.secondaryColor || '#F4EDE7',
      variants: finalVariants,
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.adminUpdateProduct(editingId, payload);
        notify(tr('Product updated.', 'পণ্য আপডেট হয়েছে।'), 'success');
      } else {
        await api.adminCreateProduct(payload);
        notify(
          lockedCategory
            ? tr(`Product added to ${lockedCategory.name}.`, `${lockedCategory.name}-এ নতুন পণ্য যোগ হয়েছে।`)
            : tr('Product added.', 'নতুন পণ্য যোগ হয়েছে।'),
          'success'
        );
      }
      await refreshCatalog();
      resetForm();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error saving product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleProductStock = (p: Product, inStock: boolean) =>
    runAdminAction(notify, async () => {
      // Backend returns a clear 400 if no variant has stock when marking in stock.
      await api.adminUpdateProduct(p.id, { inStock: !inStock });
      await refreshCatalog();
    });

  // isAvailable = shown on the storefront (independent of stock).
  const toggleProductVisibility = (p: Product) =>
    runAdminAction(
      notify,
      async () => {
        await api.adminUpdateProduct(p.id, { isAvailable: !p.isAvailable });
        await refreshCatalog();
      },
      p.isAvailable
        ? tr(`${p.name} is now hidden from the site.`, `${p.name} এখন সাইটে দেখাবে না।`)
        : tr(`${p.name} is now shown on the site.`, `${p.name} এখন সাইটে দেখাবে।`)
    );

  const deleteProduct = async (p: Product) => {
    if (!await confirmAction(tr(`"${p.name}" will be deleted. This cannot be undone.`, `"${p.name}" মুছে যাবে। এটি আর ফেরত আনা যাবে না।`))) return;
    const ok = await runAdminAction(
      notify,
      async () => {
        await api.adminDeleteProduct(p.id);
        await refreshCatalog();
      },
      tr(`Deleted ${p.name}.`, `${p.name} মুছে ফেলা হয়েছে।`)
    );
    if (ok && editingId === p.id) resetForm();
  };

  const activeCategoryFilter = lockedCategory ? lockedCategory.slug : catFilter;

  const filtered = catalog.products.filter((p) => {
    const matchesCat = activeCategoryFilter === 'all' || p.category === activeCategoryFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.company || p.brand || '').toLowerCase().includes(q) ||
      (p.subcategory || '').toLowerCase().includes(q) ||
      (p.weight || '').toLowerCase().includes(q) ||
      p.variants.some((v) => (v.sku || '').toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  const formatPriceRange = (p: Product) => {
    if (!p.variants || p.variants.length <= 1) return formatBDT(p.basePrice);
    const prices = p.variants.map((v) => v.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? formatBDT(min) : `${formatBDT(min)} – ${formatBDT(max)}`;
  };

  return (
    <div className="space-y-6">
      {lockedCategory && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <ImageThumb
              src={lockedCategory.image}
              alt={lockedCategory.name}
              sizeClass="w-12 h-12"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-semibold text-[#0F172A] truncate">
                  {lockedCategory.name}
                </h2>
                <span className="text-xs font-medium text-[#475569] bg-[#F1F5F9] px-2 py-0.5 rounded-md tabular-nums">
                  {filtered.length} {tr('products', 'টি পণ্য')}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-0.5 line-clamp-1">
                {lockedCategory.description ||
                  tr(
                    `Manage and add products inside ${lockedCategory.name}.`,
                    `${lockedCategory.name} ক্যাটাগরিতে পণ্য যোগ ও পরিচালনা করুন।`
                  )}
              </p>
            </div>
          </div>
          {onManageCategories && (
            <button type="button" onClick={onManageCategories} className={BTN_GHOST}>
              <span>{tr('Manage Categories', 'ক্যাটাগরি পরিচালনা')}</span>
            </button>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              {editingId
                ? tr('Edit Product', 'পণ্য সম্পাদনা করুন')
                : lockedCategory
                ? tr(`Add Product to ${lockedCategory.name}`, `${lockedCategory.name}-এ নতুন পণ্য যোগ করুন`)
                : tr('Add New Product', 'নতুন পণ্য যোগ করুন')}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {tr(
                'Fill in complete product details, image link, pricing, and optional box-packing specs.',
                'পণ্যের নাম, ছবির লিংক, দাম, স্টক ও প্রয়োজনীয় সব তথ্য সঠিকভাবে দিন।'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {editingId && (
              <button type="button" onClick={resetForm} className={BTN_GHOST}>
                <X className="w-4 h-4" />
                <span>{tr('Cancel', 'বাতিল')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Core Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className={LABEL_CLS}>{tr('Product Name *', 'পণ্যের নাম *')}</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={tr('e.g. Lindt Dark Truffles', 'যেমন: ডার্ক চকলেট')}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Company / Brand', 'কোম্পানি / ব্র্যান্ড')}</label>
            <input
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              placeholder={tr('e.g. Ferrero, Lindt', 'যেমন: ফেরেরো, লিন্ট')}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Subcategory / Type', 'সাব-ক্যাটাগরি / ধরন')}</label>
            <input
              value={form.subcategory}
              onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
              placeholder={tr('e.g. Truffles, Leather Wallet', 'যেমন: ট্রাফেল, লেদার ওয়ালেট')}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Category *', 'ক্যাটাগরি *')}</label>
            <select
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className={INPUT_CLS}
            >
              {catalog.categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={LABEL_CLS}>{tr('Price (৳ BDT) *', 'দাম (৳ টাকা) *')}</label>
            <input
              required={variantDrafts.length === 0}
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="0"
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Weight / Size Label', 'ওজন / সাইজ')}</label>
            <input
              value={form.weight}
              onChange={(e) => setForm({ ...form, weight: e.target.value })}
              placeholder={tr('e.g. 200g, 100ml, 1 pc', 'যেমন: ২০০ গ্রাম, ১০০ মি.লি.')}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Stock Quantity', 'স্টক পরিমাণ')}</label>
            <input
              type="number"
              min={0}
              disabled={!form.inStock || variantDrafts.length > 0}
              value={form.inStock ? form.stockQty : '0'}
              onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
              className={`${INPUT_CLS} tabular-nums disabled:bg-[#F1F5F9] disabled:text-[#94A3B8]`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Stock Status', 'স্টকের অবস্থা')}</label>
            <div className="flex items-center gap-2 h-[38px]">
              <button
                type="button"
                onClick={() => setForm({ ...form, inStock: true })}
                className={`flex-1 h-full rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  form.inStock
                    ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#166534]'
                    : 'bg-white border-[#CBD5E1] text-[#64748B]'
                }`}
              >
                {tr('In Stock', 'স্টকে আছে')}
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, inStock: false })}
                className={`flex-1 h-full rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  !form.inStock
                    ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
                    : 'bg-white border-[#CBD5E1] text-[#64748B]'
                }`}
              >
                {tr('Out of Stock', 'স্টক শেষ')}
              </button>
            </div>
          </div>

          <ImageUrlField
            value={form.image}
            onChange={(image) => setForm({ ...form, image })}
            tr={tr}
            folder="products"
            className="sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <label className={LABEL_CLS}>
              {tr('Short Description (optional)', 'সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)')}
            </label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={tr('Key highlights, materials, ingredients, or gift note…', 'পণ্য সম্পর্কে সংক্ষিপ্ত বিবরণ বা বৈশিষ্ট্য…')}
              className={INPUT_CLS}
            />
          </div>
        </div>

        {/* Toggle bar for featured + advanced specs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#F1F5F9]">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                className="rounded border-[#CBD5E1] text-[#0F172A] focus:ring-[#0F172A]"
              />
              <span>{tr('Mark as Featured Product', 'ফিচার্ড পণ্য হিসেবে দেখান')}</span>
            </label>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] hover:text-[#334155] cursor-pointer"
            >
              {showAdvanced ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>
                {tr(
                  'Variants, Dimensions & Box-Packing Details',
                  'ভ্যারিয়েন্ট, সাইজ ও বক্স-প্যাকিং তথ্য'
                )}
              </span>
            </button>
          </div>

          <button type="submit" disabled={saving} className={`${BTN_PRIMARY} h-[38px]`}>
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : editingId ? (
              <Check className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>
              {saving
                ? tr('Saving…', 'সেভ হচ্ছে…')
                : editingId
                ? tr('Save Changes', 'আপডেট করুন')
                : tr('Add Product', 'পণ্য যোগ করুন')}
            </span>
          </button>
        </div>

        {/* Expandable Complete Specs */}
        {showAdvanced && (
          <div className="pt-4 border-t border-[#E2E8F0] space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div>
                <label className={LABEL_CLS}>{tr('SKU Code', 'SKU কোড')}</label>
                <input
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="SKU-001"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>{tr('Length (cm)', 'দৈর্ঘ্য (সেমি)')}</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={form.lengthCm}
                  onChange={(e) => setForm({ ...form, lengthCm: e.target.value })}
                  placeholder="0"
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>{tr('Width (cm)', 'প্রস্থ (সেমি)')}</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={form.widthCm}
                  onChange={(e) => setForm({ ...form, widthCm: e.target.value })}
                  placeholder="0"
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>{tr('Height (cm)', 'উচ্চতা (সেমি)')}</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={form.heightCm}
                  onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                  placeholder="0"
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>{tr('Weight (grams)', 'ওজন (গ্রাম)')}</label>
                <input
                  type="number"
                  min={0}
                  value={form.weightGrams}
                  onChange={(e) => setForm({ ...form, weightGrams: e.target.value })}
                  placeholder="200"
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>{tr('Packing Units', 'প্যাকিং ইউনিট')}</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={form.packingUnits}
                  onChange={(e) => setForm({ ...form, packingUnits: e.target.value })}
                  placeholder="1"
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className={LABEL_CLS}>
                  {tr('Display Dimensions Text (optional)', 'সাইজের লেখা (ঐচ্ছিক)')}
                </label>
                <input
                  value={form.dimensionsText}
                  onChange={(e) => setForm({ ...form, dimensionsText: e.target.value })}
                  placeholder="e.g. 11 × 9 × 2 cm"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>{tr('Accent Color', 'অ্যাকসেন্ট রং')}</label>
                <input
                  type="color"
                  value={form.accentColor}
                  onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                  className="w-full h-[38px] rounded-lg border border-[#CBD5E1] cursor-pointer"
                />
              </div>
              <div>
                <label className={LABEL_CLS}>{tr('Secondary Color', 'দ্বিতীয় রং')}</label>
                <input
                  type="color"
                  value={form.secondaryColor}
                  onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                  className="w-full h-[38px] rounded-lg border border-[#CBD5E1] cursor-pointer"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.rotationAllowed}
                  onChange={(e) => setForm({ ...form, rotationAllowed: e.target.checked })}
                  className="rounded border-[#CBD5E1]"
                />
                <span>{tr('Allow rotation inside gift box', 'বক্সের ভেতরে ঘোরানো যাবে')}</span>
              </label>
              {/* Gifts always go inside the box; the switch only matters for packaging add-ons. */}
              {(() => {
                const cat = catalog.categories.find((c) => c.slug === form.category);
                return cat && builderRoleOf(cat) === 'extras';
              })() && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isInternalPackaging}
                    onChange={(e) => setForm({ ...form, isInternalPackaging: e.target.checked })}
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>
                    {tr(
                      'Goes inside the box and takes space (e.g. tissue, shred filler)',
                      'বক্সের ভেতরে যায় ও জায়গা নেয় (যেমন টিস্যু, ফিলার)'
                    )}
                  </span>
                </label>
              )}
            </div>

            {/* Box Compatibility */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#334155]">
                  {tr('Compatible Gift Boxes', 'কোন গিফট বক্সে ফিট হবে')}
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allBoxesCompatible}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        allBoxesCompatible: e.target.checked,
                        compatibleBoxIds: e.target.checked ? [] : form.compatibleBoxIds,
                      })
                    }
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>{tr('Fits All Boxes', 'সব বক্সে ফিট হবে')}</span>
                </label>
              </div>
              {!form.allBoxesCompatible && (
                <div className="flex flex-wrap gap-2">
                  {catalog.boxes.map((box) => {
                    const checked = form.compatibleBoxIds.includes(box.id);
                    return (
                      <button
                        key={box.id}
                        type="button"
                        onClick={() => toggleBoxCompatibility(box.id)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#0F172A] border-[#0F172A] text-white'
                            : 'bg-white border-[#CBD5E1] text-[#475569] hover:border-[#0F172A]'
                        }`}
                      >
                        {box.name} ({box.shortDimensions})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Multi-variant Editor */}
            <div className="space-y-2.5 pt-2 border-t border-[#F1F5F9]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#334155]">
                    {tr('Size / Pack Variants (optional)', 'সাইজ / প্যাক ভ্যারিয়েন্ট (ঐচ্ছিক)')}
                  </p>
                  <p className="text-[0.6875rem] text-[#64748B]">
                    {tr(
                      'Add multiple options (e.g. Small / Medium / Large or different colors & prices).',
                      'একাধিক সাইজ বা প্যাক যোগ করুন (যেমন: ছোট / মাঝারি / বড় ও আলাদা দাম)।'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addVariantRow}
                  className={BTN_GHOST}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr('Add Variant', 'ভ্যারিয়েন্ট যোগ')}</span>
                </button>
              </div>
              {variantDrafts.length > 0 && (
                <div className="space-y-2">
                  {variantDrafts.map((v, idx) => (
                    <div
                      key={v.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] items-center"
                    >
                      <input
                        value={v.label}
                        onChange={(e) => {
                          const next = [...variantDrafts];
                          next[idx] = { ...v, label: e.target.value };
                          setVariantDrafts(next);
                        }}
                        placeholder={tr('Label (e.g. 200g)', 'লেবেল (যেমন: ২০০ গ্রাম)')}
                        className={`${INPUT_CLS} sm:col-span-4`}
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.price}
                        onChange={(e) => {
                          const next = [...variantDrafts];
                          next[idx] = { ...v, price: e.target.value };
                          setVariantDrafts(next);
                        }}
                        placeholder={tr('Price ৳', 'দাম ৳')}
                        className={`${INPUT_CLS} tabular-nums sm:col-span-2`}
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.stock}
                        onChange={(e) => {
                          const next = [...variantDrafts];
                          next[idx] = { ...v, stock: e.target.value };
                          setVariantDrafts(next);
                        }}
                        placeholder={tr('Stock', 'স্টক')}
                        className={`${INPUT_CLS} tabular-nums sm:col-span-2`}
                      />
                      <input
                        value={v.sku}
                        onChange={(e) => {
                          const next = [...variantDrafts];
                          next[idx] = { ...v, sku: e.target.value };
                          setVariantDrafts(next);
                        }}
                        placeholder="SKU"
                        className={`${INPUT_CLS} sm:col-span-2`}
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.weightGrams}
                        onChange={(e) => {
                          const next = [...variantDrafts];
                          next[idx] = { ...v, weightGrams: e.target.value };
                          setVariantDrafts(next);
                        }}
                        placeholder={tr('g', 'গ্রাম')}
                        className={`${INPUT_CLS} tabular-nums sm:col-span-1`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setVariantDrafts(variantDrafts.filter((_, i) => i !== idx))
                        }
                        className="p-2 text-[#991B1B] hover:bg-[#FEE2E2] rounded-lg cursor-pointer justify-self-end sm:col-span-1"
                        aria-label={tr('Remove variant', 'ভ্যারিয়েন্ট সরান')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Search name, company, or SKU…', 'নাম, কোম্পানি বা SKU খুঁজুন…')}
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F172A]"
            />
          </div>
          <div className="flex items-center gap-2">
            {!lockedCategory && (
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value="all">{tr('All Categories', 'সব ক্যাটাগরি')}</option>
                {catalog.categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            <span className="text-xs text-[#64748B] tabular-nums whitespace-nowrap">
              {filtered.length} {tr('items', 'টি')}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs font-medium text-[#64748B] bg-[#F8FAFC] border-b border-[#E2E8F0] sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-4">{tr('Product', 'পণ্য')}</th>
                <th className="py-2.5 px-3">{tr('Company / Type', 'কোম্পানি / ধরন')}</th>
                <th className="py-2.5 px-3">{tr('Weight & Size', 'ওজন ও সাইজ')}</th>
                {!lockedCategory && <th className="py-2.5 px-3">{tr('Category', 'ক্যাটাগরি')}</th>}
                <th className="py-2.5 px-3 text-right">{tr('Price', 'দাম')}</th>
                <th className="py-2.5 px-3">{tr('Stock', 'স্টক')}</th>
                <th className="py-2.5 px-3">{tr('On site', 'সাইটে')}</th>
                <th className="py-2.5 px-4 text-right">{tr('Actions', 'অ্যাকশন')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={lockedCategory ? 7 : 8}
                    className="py-10 text-center text-sm text-[#64748B]"
                  >
                    {lockedCategory
                      ? tr(
                          `No products in ${lockedCategory.name} yet. Add your first product above.`,
                          `${lockedCategory.name} ক্যাটাগরিতে এখনো কোনো পণ্য নেই। উপরে থেকে নতুন পণ্য যোগ করুন।`
                        )
                      : tr('No products match your search.', 'কোনো পণ্য পাওয়া যায়নি।')}
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const inStock = p.inStock ?? (p.isAvailable && p.stock > 0);
                  const dims = p.dimensionsCm
                    ? `${p.dimensionsCm.length}×${p.dimensionsCm.width}×${p.dimensionsCm.height} cm`
                    : p.dimensions;
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <ImageThumb src={p.image} alt={p.name} fallbackColor={p.secondaryColor} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-medium text-[#0F172A]">{p.name}</p>
                              {p.isFeatured && (
                                <Star
                                  className="w-3.5 h-3.5 text-[#D97706] fill-[#F59E0B]"
                                  aria-label="Featured"
                                />
                              )}
                              {p.variants.length > 1 && (
                                <span className="text-[0.6875rem] text-[#475569] bg-[#F1F5F9] px-1.5 py-0.5 rounded tabular-nums">
                                  {p.variants.length} {tr('opts', 'ধরন')}
                                </span>
                              )}
                            </div>
                            {p.description && (
                              <p className="text-xs text-[#64748B] line-clamp-1 max-w-xs">
                                {p.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#475569]">
                        <p>{p.company || p.brand || '—'}</p>
                        {p.subcategory && p.subcategory !== (p.company || p.brand) && (
                          <p className="text-[0.6875rem] text-[#94A3B8]">{p.subcategory}</p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#475569]">
                        <p>{p.weight || p.variants[0]?.label || '—'}</p>
                        {dims && <p className="text-[0.6875rem] text-[#94A3B8] tabular-nums">{dims}</p>}
                      </td>
                      {!lockedCategory && (
                        <td className="py-2.5 px-3 text-xs text-[#475569]">{p.category}</td>
                      )}
                      <td className="py-2.5 px-3 text-right text-xs font-medium text-[#0F172A] tabular-nums whitespace-nowrap">
                        {formatPriceRange(p)}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => void toggleProductStock(p, inStock)}
                          className={`text-xs font-medium cursor-pointer hover:underline whitespace-nowrap ${
                            inStock ? 'text-[#166534]' : 'text-[#991B1B]'
                          }`}
                        >
                          {inStock
                            ? `${tr('In stock', 'আছে')} (${p.stock})`
                            : tr('Out of stock', 'শেষ')}
                        </button>
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={p.isAvailable}
                          aria-label={tr(`Show ${p.name} on site`, `${p.name} সাইটে দেখান`)}
                          onClick={() => void toggleProductVisibility(p)}
                          className="inline-flex items-center gap-2 cursor-pointer group"
                        >
                          <span
                            className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                              p.isAvailable ? 'bg-[#16A34A]' : 'bg-[#CBD5E1]'
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                                p.isAvailable ? 'translate-x-4' : ''
                              }`}
                            />
                          </span>
                          <span
                            className={`text-xs font-medium whitespace-nowrap ${
                              p.isAvailable ? 'text-[#166534]' : 'text-[#64748B]'
                            }`}
                          >
                            {p.isAvailable ? tr('Shown', 'দেখাচ্ছে') : tr('Hidden', 'লুকানো')}
                          </span>
                        </button>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(p)}
                            className="p-1.5 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#E2E8F0] cursor-pointer"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteProduct(p)}
                            className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ReadyMadePanel({ catalog, refreshCatalog, notify, tr }: PanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // What goes inside the box — fixed by the admin, shoppers cannot change it.
  const [items, setItems] = useState<SelectedProductItem[]>([]);
  const [form, setForm] = useState({
    name: '',
    occasion: '',
    price: '',
    originalPrice: '',
    description: '',
    image: '',
    boxId: catalog.boxes[0]?.id || '',
    wrappingPaperId: catalog.wrappingPapers[0]?.id || '',
  });

  const resetForm = () => {
    setEditingId(null);
    setItems([]);
    setForm({
      name: '',
      occasion: '',
      price: '',
      originalPrice: '',
      description: '',
      image: '',
      boxId: catalog.boxes[0]?.id || '',
      wrappingPaperId: catalog.wrappingPapers[0]?.id || '',
    });
  };

  const startEdit = (rm: ReadyMadeBox) => {
    setEditingId(rm.id);
    setItems((rm.items || []).map((it) => ({ ...it })));
    setForm({
      name: rm.name,
      occasion: rm.occasion || '',
      price: String(rm.price),
      originalPrice: rm.originalPrice ? String(rm.originalPrice) : '',
      description: rm.description || '',
      image: rm.image || '',
      boxId: rm.boxId || catalog.boxes[0]?.id || '',
      wrappingPaperId: rm.wrappingPaperId || catalog.wrappingPapers[0]?.id || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving) return;
          const validImage = validateRequiredImage(form.image, tr, notify);
          if (!validImage) return;
          if (items.length === 0) {
            notify(
              tr('Add at least one item inside the box.', 'বক্সের ভেতরে অন্তত একটি আইটেম যোগ করুন।'),
              'error'
            );
            return;
          }

          const originalRaw = form.originalPrice.trim();
          const payload: ReadyMadePayload = {
            name: form.name.trim(),
            occasion: form.occasion.trim() || 'Gift Set',
            price: Number(form.price) || 0,
            // Emptied on edit → null so the backend clears the old "was" price.
            originalPrice: originalRaw
              ? Number(originalRaw) || 0
              : editingId
              ? null
              : undefined,
            description: form.description.trim(),
            image: validImage,
            boxId: form.boxId,
            wrappingPaperId: form.wrappingPaperId,
            items,
          };

          setSaving(true);
          try {
            if (editingId) {
              await api.adminUpdateReadyMade(editingId, payload);
              notify(tr('Ready-made box updated.', 'রেডি-মেড বক্স আপডেট হয়েছে।'), 'success');
            } else {
              await api.adminCreateReadyMade({
                ...payload,
                isFeatured: true,
                isAvailable: true,
              });
              notify(tr('Ready-made box added.', 'রেডি-মেড বক্স যোগ হয়েছে।'), 'success');
            }
            await refreshCatalog();
            resetForm();
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Error saving ready-made box.', 'error');
          } finally {
            setSaving(false);
          }
        }}
        className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#0F172A]">
            {editingId
              ? tr('Edit Ready-Made Gift Box', 'রেডি-মেড গিফট বক্স সম্পাদনা করুন')
              : tr('Add Ready-Made Gift Box', 'রেডি-মেড গিফট বক্স যোগ করুন')}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className={BTN_GHOST}>
              <X className="w-4 h-4" />
              <span>{tr('Cancel', 'বাতিল')}</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className={LABEL_CLS}>{tr('Box Title *', 'বক্সের নাম *')}</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Occasion', 'উপলক্ষ')}</label>
            <input
              value={form.occasion}
              onChange={(e) => setForm({ ...form, occasion: e.target.value })}
              placeholder="Birthday / Anniversary"
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Price (৳) *', 'দাম (৳) *')}</label>
            <input
              required
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Original Price (optional)', 'পূর্বের দাম (ঐচ্ছিক)')}</label>
            <input
              type="number"
              min={0}
              value={form.originalPrice}
              onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Base Box', 'বেস বক্স')}</label>
            <select
              value={form.boxId}
              onChange={(e) => setForm({ ...form, boxId: e.target.value })}
              className={INPUT_CLS}
            >
              {catalog.boxes.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Wrap Paper', 'র‍্যাপিং পেপার')}</label>
            <select
              value={form.wrappingPaperId}
              onChange={(e) => setForm({ ...form, wrappingPaperId: e.target.value })}
              className={INPUT_CLS}
            >
              {catalog.wrappingPapers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <ImageUrlField
            value={form.image}
            onChange={(image) => setForm({ ...form, image })}
            tr={tr}
            folder="ready-made"
            className="sm:col-span-2"
          />
          <ReadyMadeItemsPicker
            catalog={catalog}
            items={items}
            onChange={setItems}
            boxPrice={Number(form.price) || 0}
            tr={tr}
          />
          <div className="sm:col-span-2 lg:col-span-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className={LABEL_CLS}>{tr('Description (optional)', 'বিবরণ (ঐচ্ছিক)')}</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <SubmitButton
              saving={saving}
              editing={Boolean(editingId)}
              editLabel={tr('Save Changes', 'আপডেট করুন')}
              addLabel={tr('Add Set', 'যোগ করুন')}
              tr={tr}
            />
          </div>
        </div>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs font-medium text-[#64748B] bg-[#F8FAFC] border-b border-[#E2E8F0]">
            <tr>
              <th className="py-2.5 px-4">{tr('Name', 'নাম')}</th>
              <th className="py-2.5 px-3">{tr('Occasion', 'উপলক্ষ')}</th>
              <th className="py-2.5 px-3 text-right">{tr('Price', 'দাম')}</th>
              <th className="py-2.5 px-3">{tr('Status', 'অবস্থা')}</th>
              <th className="py-2.5 px-4 text-right">{tr('Actions', 'অ্যাকশন')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {catalog.readyMadeBoxes.map((rm: ReadyMadeBox) => (
              <tr key={rm.id} className="hover:bg-[#F8FAFC]">
                <td className="py-2.5 px-4">
                  <div className="flex items-center gap-3">
                    <ImageThumb src={rm.image} alt={rm.name} fallbackColor={rm.accentColor} />
                    <span className="font-medium text-[#0F172A]">{rm.name}</span>
                  </div>
                </td>
                <td className="py-2.5 px-3 text-xs text-[#475569]">
                  <p>{rm.occasion}</p>
                  <p className="text-[0.6875rem] text-[#94A3B8] tabular-nums">
                    {(rm.items || []).reduce((n, it) => n + it.quantity, 0)} {tr('items inside', 'টি আইটেম')}
                  </p>
                </td>
                <td className="py-2.5 px-3 text-right text-xs font-medium tabular-nums">
                  {formatBDT(rm.price)}
                </td>
                <td className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() =>
                      void runAdminAction(notify, async () => {
                        await api.adminUpdateReadyMade(rm.id, { isAvailable: !rm.isAvailable });
                        await refreshCatalog();
                      })
                    }
                    className={`text-xs font-medium cursor-pointer hover:underline ${
                      rm.isAvailable ? 'text-[#166534]' : 'text-[#991B1B]'
                    }`}
                  >
                    {rm.isAvailable ? tr('Available', 'চালু') : tr('Hidden', 'লুকানো')}
                  </button>
                </td>
                <td className="py-2.5 px-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(rm)}
                      className="p-1.5 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#E2E8F0] cursor-pointer"
                      aria-label={`Edit ${rm.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!await confirmAction(tr(`"${rm.name}" will be deleted. This cannot be undone.`, `"${rm.name}" মুছে যাবে। এটি আর ফেরত আনা যাবে না।`))) return;
                        const ok = await runAdminAction(
                          notify,
                          async () => {
                            await api.adminDeleteReadyMade(rm.id);
                            await refreshCatalog();
                          },
                          tr(`Deleted ${rm.name}.`, `${rm.name} মুছে ফেলা হয়েছে।`)
                        );
                        if (ok && editingId === rm.id) resetForm();
                      }}
                      className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                      aria-label={`Delete ${rm.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReadyMadeItemsPicker({
  catalog,
  items,
  onChange,
  boxPrice,
  tr,
}: {
  catalog: CatalogSnapshot;
  items: SelectedProductItem[];
  onChange: (next: SelectedProductItem[]) => void;
  boxPrice: number;
  tr: (en: string, bn: string) => string;
}) {
  const products = catalog.products;
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [qty, setQty] = useState(1);
  const picked = products.find((p) => p.id === productId);

  const lookup = (it: SelectedProductItem) => {
    const product = products.find((p) => p.id === it.productId);
    const variant = product?.variants.find((v) => v.id === it.variantId);
    return { product, variant };
  };

  const itemsTotal = items.reduce((sum, it) => sum + (lookup(it).variant?.price ?? 0) * it.quantity, 0);

  const add = () => {
    if (!picked) return;
    const vId = variantId || picked.variants[0]?.id;
    if (!vId) return;
    const q = Math.min(50, Math.max(1, Math.round(qty) || 1));
    const existing = items.findIndex((it) => it.productId === picked.id && it.variantId === vId);
    if (existing >= 0) {
      onChange(
        items.map((it, i) => (i === existing ? { ...it, quantity: Math.min(50, it.quantity + q) } : it))
      );
    } else {
      onChange([...items, { productId: picked.id, variantId: vId, quantity: q }]);
    }
    setProductId('');
    setVariantId('');
    setQty(1);
  };

  const setQuantity = (index: number, q: number) =>
    onChange(items.map((it, i) => (i === index ? { ...it, quantity: Math.min(50, Math.max(1, q)) } : it)));

  return (
    <div className="sm:col-span-2 lg:col-span-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-[#0F172A]">
          {tr("What's inside the box *", 'বক্সের ভেতরে কী কী থাকবে *')}
        </p>
        <p className="text-xs text-[#64748B]">
          {tr('Shoppers get exactly these items; they cannot change them.', 'কাস্টমার ঠিক এই আইটেমগুলোই পাবে, পরিবর্তন করতে পারবে না।')}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_5.5rem_auto] gap-2.5 items-end">
        <div>
          <label className={LABEL_CLS}>{tr('Product', 'পণ্য')}</label>
          <select
            value={productId}
            onChange={(e) => {
              setProductId(e.target.value);
              setVariantId('');
            }}
            className={INPUT_CLS}
          >
            <option value="">{tr('Choose a product…', 'পণ্য বাছাই করুন…')}</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {!p.isAvailable ? ` (${tr('hidden', 'লুকানো')})` : ''}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>{tr('Size / Option', 'সাইজ / ধরন')}</label>
          <select
            value={variantId || picked?.variants[0]?.id || ''}
            onChange={(e) => setVariantId(e.target.value)}
            disabled={!picked}
            className={`${INPUT_CLS} disabled:opacity-60`}
          >
            {!picked && <option value="">—</option>}
            {picked?.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label} · {formatBDT(v.price)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>{tr('Qty', 'পরিমাণ')}</label>
          <input
            type="number"
            min={1}
            max={50}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className={`${INPUT_CLS} tabular-nums`}
          />
        </div>
        <button type="button" onClick={add} disabled={!picked} className={`${BTN_GHOST} disabled:opacity-50 disabled:cursor-not-allowed justify-center`}>
          <Plus className="w-4 h-4" />
          <span>{tr('Add item', 'যোগ করুন')}</span>
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-[#94A3B8] py-2">
          {tr('No items yet. Pick a product above and click "Add item".', 'এখনো কোনো আইটেম নেই। উপরে থেকে পণ্য বাছাই করে "যোগ করুন" চাপুন।')}
        </p>
      ) : (
        <ul className="divide-y divide-[#E2E8F0] rounded-md border border-[#E2E8F0] bg-white">
          {items.map((it, i) => {
            const { product, variant } = lookup(it);
            return (
              <li key={`${it.productId}-${it.variantId}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
                <ImageThumb src={product?.image} alt={product?.name || ''} fallbackColor={product?.secondaryColor} />
                <div className="min-w-0 flex-1 basis-[9rem]">
                  <p className="text-sm font-medium text-[#0F172A] line-clamp-2 break-words">
                    {product?.name || tr('Deleted product', 'মুছে ফেলা পণ্য')}
                  </p>
                  <p className="text-xs text-[#64748B] tabular-nums">
                    {variant ? `${variant.label} · ${formatBDT(variant.price)}` : tr('Option not found', 'ধরন পাওয়া যায়নি')}
                    {product && !product.isAvailable ? ` · ${tr('hidden on site', 'সাইটে লুকানো')}` : ''}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                <div className="flex items-center rounded-md border border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => setQuantity(i, it.quantity - 1)}
                    disabled={it.quantity <= 1}
                    className="px-2 py-1 text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    aria-label={tr('Decrease', 'কমান')}
                  >
                    −
                  </button>
                  <span className="w-7 text-center text-sm tabular-nums">{it.quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(i, it.quantity + 1)}
                    disabled={it.quantity >= 50}
                    className="px-2 py-1 text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    aria-label={tr('Increase', 'বাড়ান')}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, j) => j !== i))}
                  className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                  aria-label={tr('Remove item', 'আইটেম সরান')}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {items.length > 0 && (
        <p className="text-xs text-[#475569] tabular-nums">
          {tr('Items value', 'আইটেমগুলোর দাম')}: <span className="font-semibold">{formatBDT(itemsTotal)}</span>
          {boxPrice > 0 && (
            <>
              {' · '}
              {tr('Box price', 'বক্সের দাম')}: <span className="font-semibold">{formatBDT(boxPrice)}</span>
            </>
          )}
        </p>
      )}
    </div>
  );
}

export function BoxesPanel({ catalog, refreshCatalog, notify, tr }: PanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    dimensions: '',
    shortDimensions: '',
    colorKey: 'pink' as BoxColorKey,
    basePrice: 150,
    stock: 30,
    capacityLabel: 'Fits 4–6 small gifts',
    image: '',
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: '',
      dimensions: '',
      shortDimensions: '',
      colorKey: 'pink',
      basePrice: 150,
      stock: 30,
      capacityLabel: 'Fits 4–6 small gifts',
      image: '',
    });
  };

  const startEdit = (box: GiftBoxItem) => {
    setEditingId(box.id);
    setForm({
      name: box.name,
      dimensions: box.dimensions,
      shortDimensions: box.shortDimensions,
      colorKey: box.colorKey,
      basePrice: box.basePrice,
      stock: box.stock,
      capacityLabel: box.capacityLabel,
      image: box.image || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving) return;
          const validImage = validateRequiredImage(form.image, tr, notify);
          if (!validImage) return;

          setSaving(true);
          try {
            if (editingId) {
              await api.adminUpdateBox(editingId, {
                name: form.name.trim(),
                dimensions: form.dimensions.trim(),
                shortDimensions: form.shortDimensions.trim(),
                colorKey: form.colorKey,
                basePrice: Number(form.basePrice) || 0,
                stock: Number(form.stock) || 0,
                capacityLabel: form.capacityLabel.trim(),
                image: validImage,
              });
              notify(tr('Box updated.', 'বক্স আপডেট হয়েছে।'), 'success');
            } else {
              await api.adminCreateBox({
                ...form,
                name: form.name.trim(),
                dimensions: form.dimensions.trim(),
                shortDimensions: form.shortDimensions.trim(),
                image: validImage,
                colorName: form.name.trim(),
                description: `${form.name.trim()}. Dimensions: ${form.dimensions.trim()}.`,
                maxItems: 8,
                isAvailable: true,
              });
              notify(tr('Box added.', 'নতুন বক্স যোগ হয়েছে।'), 'success');
            }
            await refreshCatalog();
            resetForm();
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Error saving box.', 'error');
          } finally {
            setSaving(false);
          }
        }}
        className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#0F172A]">
            {editingId
              ? tr('Edit Gift Box', 'গিফট বক্স সম্পাদনা করুন')
              : tr('Add Gift Box', 'নতুন গিফট বক্স যোগ করুন')}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className={BTN_GHOST}>
              <X className="w-4 h-4" />
              <span>{tr('Cancel', 'বাতিল')}</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className={LABEL_CLS}>{tr('Box Name *', 'বক্সের নাম *')}</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Blush Velvet Box"
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Dimensions *', 'সাইজ *')}</label>
            <input
              required
              value={form.dimensions}
              onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
              placeholder="9 × 6 × 3 in"
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Short Label *', 'শর্ট লেবেল *')}</label>
            <input
              required
              value={form.shortDimensions}
              onChange={(e) => setForm({ ...form, shortDimensions: e.target.value })}
              placeholder="9/6/3"
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Price (৳)', 'দাম (৳)')}</label>
            <input
              required
              type="number"
              min={0}
              value={form.basePrice}
              onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Stock', 'স্টক')}</label>
            <input
              required
              type="number"
              min={0}
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <ImageUrlField
            value={form.image}
            onChange={(image) => setForm({ ...form, image })}
            tr={tr}
            folder="boxes"
            className="sm:col-span-2 lg:col-span-5"
          />
          <SubmitButton
            saving={saving}
            editing={Boolean(editingId)}
            editLabel={tr('Save', 'সেভ')}
            addLabel={tr('Add Box', 'যোগ করুন')}
            tr={tr}
          />
        </div>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs font-medium text-[#64748B] bg-[#F8FAFC] border-b border-[#E2E8F0]">
            <tr>
              <th className="py-2.5 px-4">{tr('Box', 'বক্স')}</th>
              <th className="py-2.5 px-3">{tr('Dimensions', 'সাইজ')}</th>
              <th className="py-2.5 px-3">{tr('Price (৳)', 'দাম (৳)')}</th>
              <th className="py-2.5 px-3">{tr('Stock', 'স্টক')}</th>
              <th className="py-2.5 px-4 text-right">{tr('Actions', 'অ্যাকশন')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {catalog.boxes.map((box: GiftBoxItem) => (
              <tr key={box.id} className="hover:bg-[#F8FAFC]">
                <td className="py-2.5 px-4">
                  <div className="flex items-center gap-3">
                    <ImageThumb src={box.image} alt={box.name} />
                    <span className="font-medium text-[#0F172A]">{box.name}</span>
                  </div>
                </td>
                <td className="py-2.5 px-3 text-xs text-[#64748B]">{box.dimensions}</td>
                <td className="py-2.5 px-3">
                  <input
                    type="number"
                    min={0}
                    defaultValue={box.basePrice}
                    onBlur={(e) =>
                      commitInlineNumber(e.currentTarget, box.basePrice, (val) =>
                        runAdminAction(
                          notify,
                          async () => {
                            await api.adminUpdateBox(box.id, { basePrice: val });
                            await refreshCatalog();
                          },
                          tr('Box price updated.', 'দাম আপডেট হয়েছে।')
                        )
                      )
                    }
                    className="w-24 px-2 py-1 text-xs tabular-nums border border-[#CBD5E1] rounded-md"
                  />
                </td>
                <td className="py-2.5 px-3 text-xs tabular-nums">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    defaultValue={box.stock}
                    onBlur={(e) =>
                      commitInlineNumber(
                        e.currentTarget,
                        box.stock,
                        (val) =>
                          runAdminAction(
                            notify,
                            async () => {
                              await api.adminUpdateBox(box.id, { stock: val });
                              await refreshCatalog();
                            },
                            tr('Stock updated.', 'স্টক আপডেট হয়েছে।')
                          ),
                        true
                      )
                    }
                    className="w-20 px-2 py-1 text-xs tabular-nums border border-[#CBD5E1] rounded-md"
                  />
                </td>
                <td className="py-2.5 px-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(box)}
                      className="p-1.5 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#E2E8F0] cursor-pointer"
                      aria-label={`Edit ${box.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!await confirmAction(tr(`"${box.name}" will be deleted. This cannot be undone.`, `"${box.name}" মুছে যাবে। এটি আর ফেরত আনা যাবে না।`))) return;
                        const ok = await runAdminAction(
                          notify,
                          async () => {
                            await api.adminDeleteBox(box.id);
                            await refreshCatalog();
                          },
                          tr(`Deleted ${box.name}.`, `${box.name} মুছে ফেলা হয়েছে।`)
                        );
                        if (ok && editingId === box.id) resetForm();
                      }}
                      className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                      aria-label={`Delete ${box.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PapersPanel({ catalog, refreshCatalog, notify, tr }: PanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    color: '',
    price: 60,
    stock: 50,
    swatchPrimary: '#F2C6CE',
    swatchSecondary: '#DF9EA9',
    image: '',
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: '',
      color: '',
      price: 60,
      stock: 50,
      swatchPrimary: '#F2C6CE',
      swatchSecondary: '#DF9EA9',
      image: '',
    });
  };

  const startEdit = (wp: WrappingPaper) => {
    setEditingId(wp.id);
    setForm({
      name: wp.name,
      color: wp.color,
      price: wp.price,
      stock: wp.stock,
      swatchPrimary: wp.swatchPrimary,
      swatchSecondary: wp.swatchSecondary,
      image: wp.image || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving) return;
          const validImage = validateRequiredImage(form.image, tr, notify);
          if (!validImage) return;

          setSaving(true);
          try {
            if (editingId) {
              await api.adminUpdatePaper(editingId, {
                name: form.name.trim(),
                color: form.color.trim(),
                price: Number(form.price) || 0,
                stock: Number(form.stock) || 0,
                swatchPrimary: form.swatchPrimary,
                swatchSecondary: form.swatchSecondary,
                image: validImage,
              });
              notify(tr('Wrapping paper updated.', 'র‍্যাপিং পেপার আপডেট হয়েছে।'), 'success');
            } else {
              await api.adminCreatePaper({
                ...form,
                name: form.name.trim(),
                color: form.color.trim(),
                image: validImage,
                patternType: 'polka-dot',
                description: `${form.color.trim()} wrapping design.`,
                isActive: true,
              });
              notify(tr('Wrapping paper added.', 'র‍্যাপিং পেপার যোগ হয়েছে।'), 'success');
            }
            await refreshCatalog();
            resetForm();
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Error saving wrapping paper.', 'error');
          } finally {
            setSaving(false);
          }
        }}
        className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#0F172A]">
            {editingId
              ? tr('Edit Wrapping Paper', 'র‍্যাপিং পেপার সম্পাদনা করুন')
              : tr('Add Wrapping Paper', 'নতুন র‍্যাপিং পেপার যোগ করুন')}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className={BTN_GHOST}>
              <X className="w-4 h-4" />
              <span>{tr('Cancel', 'বাতিল')}</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className={LABEL_CLS}>{tr('Design Name *', 'ডিজাইনের নাম *')}</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Sage Botanical"
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Color *', 'রং *')}</label>
            <input
              required
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              placeholder="Sage"
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Price (0 = Free)', 'দাম (0 = ফ্রি)')}</label>
            <input
              required
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Stock', 'স্টক')}</label>
            <input
              required
              type="number"
              min={0}
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Swatch', 'সোয়াচ')}</label>
            <input
              type="color"
              value={form.swatchPrimary}
              onChange={(e) => setForm({ ...form, swatchPrimary: e.target.value })}
              className="w-full h-[38px] rounded-lg border border-[#CBD5E1] cursor-pointer"
            />
          </div>
          <ImageUrlField
            value={form.image}
            onChange={(image) => setForm({ ...form, image })}
            tr={tr}
            folder="papers"
            className="sm:col-span-2 lg:col-span-5"
          />
          <SubmitButton
            saving={saving}
            editing={Boolean(editingId)}
            editLabel={tr('Save', 'সেভ')}
            addLabel={tr('Add Wrap', 'যোগ করুন')}
            tr={tr}
          />
        </div>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs font-medium text-[#64748B] bg-[#F8FAFC] border-b border-[#E2E8F0]">
            <tr>
              <th className="py-2.5 px-4">{tr('Design', 'ডিজাইন')}</th>
              <th className="py-2.5 px-3">{tr('Price (৳)', 'দাম (৳)')}</th>
              <th className="py-2.5 px-3">{tr('Stock', 'স্টক')}</th>
              <th className="py-2.5 px-3">{tr('Status', 'অবস্থা')}</th>
              <th className="py-2.5 px-4 text-right">{tr('Actions', 'অ্যাকশন')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {catalog.wrappingPapers.map((wp: WrappingPaper) => (
              <tr key={wp.id} className="hover:bg-[#F8FAFC]">
                <td className="py-2.5 px-4">
                  <div className="flex items-center gap-3">
                    <ImageThumb src={wp.image} alt={wp.name} fallbackColor={wp.swatchPrimary} />
                    <span className="font-medium text-[#0F172A]">{wp.name}</span>
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <input
                    type="number"
                    min={0}
                    defaultValue={wp.price}
                    onBlur={(e) =>
                      commitInlineNumber(e.currentTarget, wp.price, (val) =>
                        runAdminAction(
                          notify,
                          async () => {
                            await api.adminUpdatePaper(wp.id, { price: val });
                            await refreshCatalog();
                          },
                          tr('Price updated.', 'দাম আপডেট হয়েছে।')
                        )
                      )
                    }
                    className="w-20 px-2 py-1 text-xs tabular-nums border border-[#CBD5E1] rounded-md"
                  />
                </td>
                <td className="py-2.5 px-3 text-xs tabular-nums">{wp.stock}</td>
                <td className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() =>
                      void runAdminAction(notify, async () => {
                        await api.adminUpdatePaper(wp.id, { isActive: !wp.isActive });
                        await refreshCatalog();
                      })
                    }
                    className={`text-xs font-medium cursor-pointer hover:underline ${
                      wp.isActive ? 'text-[#166534]' : 'text-[#64748B]'
                    }`}
                  >
                    {wp.isActive ? tr('Active', 'চালু') : tr('Hidden', 'লুকানো')}
                  </button>
                </td>
                <td className="py-2.5 px-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(wp)}
                      className="p-1.5 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#E2E8F0] cursor-pointer"
                      aria-label={`Edit ${wp.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!await confirmAction(tr(`"${wp.name}" will be deleted. This cannot be undone.`, `"${wp.name}" মুছে যাবে। এটি আর ফেরত আনা যাবে না।`))) return;
                        const ok = await runAdminAction(
                          notify,
                          async () => {
                            await api.adminDeletePaper(wp.id);
                            await refreshCatalog();
                          },
                          tr(`Deleted ${wp.name}.`, `${wp.name} মুছে ফেলা হয়েছে।`)
                        );
                        if (ok && editingId === wp.id) resetForm();
                      }}
                      className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                      aria-label={`Delete ${wp.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function RibbonsPanel({ catalog, refreshCatalog, notify, tr }: PanelProps) {
  const [ribbonTypes, setRibbonTypes] = useState<RibbonType[]>(catalog.ribbonTypes);
  const [ribbonColors, setRibbonColors] = useState<RibbonColor[]>(catalog.ribbonColors);
  const [bowStyles, setBowStyles] = useState<BowStyle[]>(catalog.bowStyles);
  const emptyRibbon = { name: '', price: 30, image: '' };
  const emptyColor = { name: '', hex: '#B86B77' };
  const emptyBow = { name: '', price: 40, image: '' };
  const [newRibbon, setNewRibbon] = useState(emptyRibbon);
  const [newColor, setNewColor] = useState(emptyColor);
  const [newBow, setNewBow] = useState(emptyBow);

  const [saving, setSaving] = useState(false);

  /** Persists the full ribbon/colour/bow lists; local state only changes after success. */
  const saveAll = async (
    nextTypes = ribbonTypes,
    nextColors = ribbonColors,
    nextBows = bowStyles,
    successMsg = tr('Ribbons & bows saved.', 'রিবন ও বো সেভ হয়েছে।')
  ): Promise<boolean> => {
    if (saving) return false;
    setSaving(true);
    const ok = await runAdminAction(
      notify,
      async () => {
        await api.adminUpdateRibbons({
          ribbonTypes: nextTypes,
          ribbonColors: nextColors,
          bowStyles: nextBows,
        });
        await refreshCatalog();
      },
      successMsg
    );
    setSaving(false);
    if (ok) {
      setRibbonTypes(nextTypes);
      setRibbonColors(nextColors);
      setBowStyles(nextBows);
    }
    return ok;
  };

  // Each builder turns a filled "add" form into a list item, or returns null (after a message) if it is not ready.
  const buildRibbon = (): RibbonType | null => {
    if (!newRibbon.name.trim()) {
      notify(tr('Enter the ribbon name.', 'রিবনের নাম লিখুন।'), 'error');
      return null;
    }
    const image = validateRequiredImage(newRibbon.image, tr, notify);
    if (!image) return null;
    return {
      id: `rt-${Date.now()}`,
      name: newRibbon.name.trim(),
      price: Math.max(0, newRibbon.price || 0),
      textureStyle: 'satin',
      description: '',
      isAvailable: true,
      image,
    };
  };
  const buildColor = (): RibbonColor | null => {
    if (!newColor.name.trim()) {
      notify(tr('Enter the color name.', 'রঙের নাম লিখুন।'), 'error');
      return null;
    }
    return {
      id: `rc-${Date.now()}`,
      name: newColor.name.trim(),
      hex: newColor.hex,
      sheenHex: newColor.hex,
      isAvailable: true,
    };
  };
  const buildBow = (): BowStyle | null => {
    if (!newBow.name.trim()) {
      notify(tr('Enter the bow name.', 'বো-এর নাম লিখুন।'), 'error');
      return null;
    }
    const image = validateRequiredImage(newBow.image, tr, notify);
    if (!image) return null;
    return {
      id: `bow-${Date.now()}`,
      name: newBow.name.trim(),
      price: Math.max(0, newBow.price || 0),
      description: '',
      isAvailable: true,
      styleKey: 'classic',
      image,
    };
  };

  const addRibbon = async () => {
    const item = buildRibbon();
    if (!item) return;
    if (await saveAll([...ribbonTypes, item], ribbonColors, bowStyles, tr('Ribbon added.', 'রিবন যোগ হয়েছে।'))) {
      setNewRibbon(emptyRibbon);
    }
  };
  const addColor = async () => {
    const item = buildColor();
    if (!item) return;
    if (await saveAll(ribbonTypes, [...ribbonColors, item], bowStyles, tr('Color added.', 'রং যোগ হয়েছে।'))) {
      setNewColor(emptyColor);
    }
  };
  const addBow = async () => {
    const item = buildBow();
    if (!item) return;
    if (await saveAll(ribbonTypes, ribbonColors, [...bowStyles, item], tr('Bow added.', 'বো যোগ হয়েছে।'))) {
      setNewBow(emptyBow);
    }
  };

  // "Save All" also keeps anything typed into an add form, so a filled form is never lost.
  const saveEverything = async () => {
    let types = ribbonTypes;
    let colors = ribbonColors;
    let bows = bowStyles;
    if (newRibbon.name.trim() || newRibbon.image.trim()) {
      const item = buildRibbon();
      if (!item) return;
      types = [...types, item];
    }
    if (newColor.name.trim()) {
      const item = buildColor();
      if (!item) return;
      colors = [...colors, item];
    }
    if (newBow.name.trim() || newBow.image.trim()) {
      const item = buildBow();
      if (!item) return;
      bows = [...bows, item];
    }
    if (await saveAll(types, colors, bows)) {
      if (types !== ribbonTypes) setNewRibbon(emptyRibbon);
      if (colors !== ribbonColors) setNewColor(emptyColor);
      if (bows !== bowStyles) setNewBow(emptyBow);
    }
  };

  const confirmDelete = (name: string) =>
    confirmAction(tr(`"${name}" will be deleted. This cannot be undone.`, `"${name}" মুছে যাবে। এটি আর ফেরত আনা যাবে না।`));

  const priceCell = (current: number, onSave: (val: number) => Promise<boolean>) => (
    <input
      type="number"
      min={0}
      defaultValue={current}
      onBlur={(e) => commitInlineNumber(e.currentTarget, current, onSave, true)}
      className="w-24 px-2 py-1 text-xs tabular-nums border border-[#CBD5E1] rounded-md"
      aria-label={tr('Price', 'দাম')}
    />
  );

  const deleteButton = (name: string, onDelete: () => Promise<boolean>) => (
    <button
      type="button"
      onClick={async () => {
        if (!(await confirmDelete(name))) return;
        await onDelete();
      }}
      disabled={saving}
      className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer disabled:opacity-50"
      aria-label={`${tr('Delete', 'মুছুন')} ${name}`}
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );

  const emptyRow = (cols: number, text: string) => (
    <tr>
      <td colSpan={cols} className="py-6 px-4 text-center text-xs text-[#94A3B8]">
        {text}
      </td>
    </tr>
  );

  const TABLE_WRAP = 'border border-[#E2E8F0] rounded-lg overflow-x-auto';
  const THEAD = 'text-xs font-medium text-[#64748B] bg-[#F8FAFC] border-b border-[#E2E8F0]';
  const CARD = 'bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 space-y-4';
  const ADD_BTN = `${BTN_PRIMARY} h-[38px] w-full sm:w-auto`;
  const PRICE_INPUT = 'w-full px-3 py-2 text-sm bg-white text-[#0F172A] border border-[#CBD5E1] rounded-lg tabular-nums focus:outline-none focus:border-[#0F172A]';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">
            {tr('Ribbon Materials, Colors & Bow Styles', 'রিবন, রং ও বো স্টাইল')}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {tr(
              'Fill a form and press Add. The item is saved at once and appears in the table below it.',
              'ফর্ম পূরণ করে "যোগ করুন" চাপুন। সাথে সাথে সেভ হয়ে নিচের টেবিলে জমা হবে।'
            )}
          </p>
        </div>
        <button type="button" disabled={saving} onClick={() => void saveEverything()} className={BTN_PRIMARY}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          <span>{saving ? tr('Saving…', 'সেভ হচ্ছে…') : tr('Save All Changes', 'সব সেভ করুন')}</span>
        </button>
      </div>

      {/* Ribbon Types */}
      <section className={CARD}>
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">{tr('Ribbon Types', 'রিবনের ধরন')}</p>
          <span className="text-xs text-[#64748B] tabular-nums">{ribbonTypes.length}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_7rem] lg:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1.4fr)_auto] gap-3 items-end">
          <div>
            <label className={LABEL_CLS}>{tr('Name *', 'নাম *')}</label>
            <input
              value={newRibbon.name}
              onChange={(e) => setNewRibbon({ ...newRibbon, name: e.target.value })}
              placeholder={tr('e.g. Satin Ribbon', 'যেমন: সাটিন রিবন')}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Price (৳)', 'দাম (৳)')}</label>
            <input
              type="number"
              min={0}
              value={newRibbon.price}
              onChange={(e) => setNewRibbon({ ...newRibbon, price: Number(e.target.value) })}
              className={PRICE_INPUT}
            />
          </div>
          <ImageUrlField
            label={tr('Image *', 'ছবি *')}
            value={newRibbon.image}
            onChange={(image) => setNewRibbon({ ...newRibbon, image })}
            tr={tr}
            folder="ribbons"
            className="sm:col-span-2 lg:col-span-1"
          />
          <button type="button" onClick={() => void addRibbon()} disabled={saving} className={`${ADD_BTN} sm:col-span-2 lg:col-span-1`}>
            <Plus className="w-4 h-4" />
            <span>{tr('Add ribbon', 'যোগ করুন')}</span>
          </button>
        </div>
        <div className={TABLE_WRAP}>
          <table className="w-full text-sm text-left">
            <thead className={THEAD}>
              <tr>
                <th className="py-2.5 px-4">{tr('Ribbon', 'রিবন')}</th>
                <th className="py-2.5 px-3">{tr('Price (৳)', 'দাম (৳)')}</th>
                <th className="py-2.5 px-3">{tr('Change image', 'ছবি বদলান')}</th>
                <th className="py-2.5 px-4 text-right">{tr('Delete', 'মুছুন')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {ribbonTypes.length === 0 && emptyRow(4, tr('No ribbons yet. Add one above.', 'এখনো কোনো রিবন নেই। উপরের ফর্ম থেকে যোগ করুন।'))}
              {ribbonTypes.map((rt) => (
                <tr key={rt.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <ImageThumb src={rt.image} alt={rt.name} sizeClass="w-10 h-10" />
                      <span className="font-medium text-[#0F172A] truncate">{rt.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    {priceCell(rt.price, (val) =>
                      saveAll(
                        ribbonTypes.map((r) => (r.id === rt.id ? { ...r, price: val } : r)),
                        ribbonColors,
                        bowStyles,
                        tr('Price updated.', 'দাম আপডেট হয়েছে।')
                      )
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <ImageUploadButton
                      folder="ribbons"
                      compact
                      tr={tr}
                      onUploaded={(url) =>
                        void saveAll(
                          ribbonTypes.map((r) => (r.id === rt.id ? { ...r, image: url } : r)),
                          ribbonColors,
                          bowStyles,
                          tr('Image updated.', 'ছবি আপডেট হয়েছে।')
                        )
                      }
                    />
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {deleteButton(rt.name, () =>
                      saveAll(ribbonTypes.filter((x) => x.id !== rt.id), ribbonColors, bowStyles, tr('Deleted.', 'মুছে ফেলা হয়েছে।'))
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Ribbon Colors */}
      <section className={CARD}>
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">{tr('Ribbon Colors', 'রিবনের রং')}</p>
          <span className="text-xs text-[#64748B] tabular-nums">{ribbonColors.length}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_auto] gap-3 items-end">
          <div>
            <label className={LABEL_CLS}>{tr('Color name *', 'রঙের নাম *')}</label>
            <input
              value={newColor.name}
              onChange={(e) => setNewColor({ ...newColor, name: e.target.value })}
              placeholder={tr('e.g. Rose Pink', 'যেমন: গোলাপি')}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Color', 'রং')}</label>
            <input
              type="color"
              value={newColor.hex}
              onChange={(e) => setNewColor({ ...newColor, hex: e.target.value })}
              className="w-full sm:w-16 h-[38px] rounded-lg border border-[#CBD5E1] cursor-pointer"
              aria-label={tr('Pick a color', 'রং বাছুন')}
            />
          </div>
          <button type="button" onClick={() => void addColor()} disabled={saving} className={ADD_BTN}>
            <Plus className="w-4 h-4" />
            <span>{tr('Add color', 'যোগ করুন')}</span>
          </button>
        </div>
        <div className={TABLE_WRAP}>
          <table className="w-full text-sm text-left">
            <thead className={THEAD}>
              <tr>
                <th className="py-2.5 px-4">{tr('Color', 'রং')}</th>
                <th className="py-2.5 px-3">{tr('Code', 'কোড')}</th>
                <th className="py-2.5 px-4 text-right">{tr('Delete', 'মুছুন')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {ribbonColors.length === 0 && emptyRow(3, tr('No colors yet. Add one above.', 'এখনো কোনো রং নেই। উপরের ফর্ম থেকে যোগ করুন।'))}
              {ribbonColors.map((rc) => (
                <tr key={rc.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-6 h-6 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: rc.hex }}
                      />
                      <span className="font-medium text-[#0F172A] truncate">{rc.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#64748B] uppercase tabular-nums">{rc.hex}</td>
                  <td className="py-2.5 px-4 text-right">
                    {deleteButton(rc.name, () =>
                      saveAll(ribbonTypes, ribbonColors.filter((x) => x.id !== rc.id), bowStyles, tr('Deleted.', 'মুছে ফেলা হয়েছে।'))
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bow Styles */}
      <section className={CARD}>
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">{tr('Bow Styles', 'বো স্টাইল')}</p>
          <span className="text-xs text-[#64748B] tabular-nums">{bowStyles.length}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_7rem] lg:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1.4fr)_auto] gap-3 items-end">
          <div>
            <label className={LABEL_CLS}>{tr('Name *', 'নাম *')}</label>
            <input
              value={newBow.name}
              onChange={(e) => setNewBow({ ...newBow, name: e.target.value })}
              placeholder={tr('e.g. Classic Bow', 'যেমন: ক্লাসিক বো')}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Price (৳)', 'দাম (৳)')}</label>
            <input
              type="number"
              min={0}
              value={newBow.price}
              onChange={(e) => setNewBow({ ...newBow, price: Number(e.target.value) })}
              className={PRICE_INPUT}
            />
          </div>
          <ImageUrlField
            label={tr('Image *', 'ছবি *')}
            value={newBow.image}
            onChange={(image) => setNewBow({ ...newBow, image })}
            tr={tr}
            folder="bows"
            className="sm:col-span-2 lg:col-span-1"
          />
          <button type="button" onClick={() => void addBow()} disabled={saving} className={`${ADD_BTN} sm:col-span-2 lg:col-span-1`}>
            <Plus className="w-4 h-4" />
            <span>{tr('Add bow', 'যোগ করুন')}</span>
          </button>
        </div>
        <div className={TABLE_WRAP}>
          <table className="w-full text-sm text-left">
            <thead className={THEAD}>
              <tr>
                <th className="py-2.5 px-4">{tr('Bow', 'বো')}</th>
                <th className="py-2.5 px-3">{tr('Price (৳)', 'দাম (৳)')}</th>
                <th className="py-2.5 px-3">{tr('Change image', 'ছবি বদলান')}</th>
                <th className="py-2.5 px-4 text-right">{tr('Delete', 'মুছুন')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {bowStyles.length === 0 && emptyRow(4, tr('No bows yet. Add one above.', 'এখনো কোনো বো নেই। উপরের ফর্ম থেকে যোগ করুন।'))}
              {bowStyles.map((bow) => (
                <tr key={bow.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <ImageThumb src={bow.image} alt={bow.name} sizeClass="w-10 h-10" />
                      <span className="font-medium text-[#0F172A] truncate">{bow.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    {priceCell(bow.price, (val) =>
                      saveAll(
                        ribbonTypes,
                        ribbonColors,
                        bowStyles.map((b) => (b.id === bow.id ? { ...b, price: val } : b)),
                        tr('Price updated.', 'দাম আপডেট হয়েছে।')
                      )
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <ImageUploadButton
                      folder="bows"
                      compact
                      tr={tr}
                      onUploaded={(url) =>
                        void saveAll(
                          ribbonTypes,
                          ribbonColors,
                          bowStyles.map((b) => (b.id === bow.id ? { ...b, image: url } : b)),
                          tr('Image updated.', 'ছবি আপডেট হয়েছে।')
                        )
                      }
                    />
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {deleteButton(bow.name, () =>
                      saveAll(ribbonTypes, ribbonColors, bowStyles.filter((x) => x.id !== bow.id), tr('Deleted.', 'মুছে ফেলা হয়েছে।'))
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function CardDesignsPanel({ catalog, refreshCatalog, notify, tr }: PanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    tier: 'basic' as 'basic' | 'premium' | 'custom',
    price: 0,
    bgHex: '#FAF6F2',
    description: '',
    image: '',
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: '',
      tier: 'basic',
      price: 0,
      bgHex: '#FAF6F2',
      description: '',
      image: '',
    });
  };

  const startEdit = (card: CardDesign) => {
    setEditingId(card.id);
    setForm({
      name: card.name,
      tier: card.tier,
      price: card.price,
      bgHex: card.bgHex,
      description: card.description || '',
      image: card.image || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving) return;
          const validImage = validateRequiredImage(form.image, tr, notify);
          if (!validImage) return;

          setSaving(true);
          try {
            if (editingId) {
              await api.adminUpdateCardDesign(editingId, {
                name: form.name.trim(),
                tier: form.tier,
                price: Number(form.price) || 0,
                bgHex: form.bgHex,
                description: form.description.trim(),
                image: validImage,
              });
              notify(tr('Card design updated.', 'কার্ড ডিজাইন আপডেট হয়েছে।'), 'success');
            } else {
              await api.adminCreateCardDesign({
                ...form,
                name: form.name.trim(),
                image: validImage,
                borderHex: '#E2E8F0',
                textHex: '#231F20',
                motif: 'minimal',
                isActive: true,
              });
              notify(tr('Card design added.', 'কার্ড ডিজাইন যোগ হয়েছে।'), 'success');
            }
            await refreshCatalog();
            resetForm();
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Error saving card design.', 'error');
          } finally {
            setSaving(false);
          }
        }}
        className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#0F172A]">
            {editingId
              ? tr('Edit Card Design', 'কার্ড ডিজাইন সম্পাদনা করুন')
              : tr('Add Card Design', 'নতুন কার্ড ডিজাইন যোগ করুন')}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className={BTN_GHOST}>
              <X className="w-4 h-4" />
              <span>{tr('Cancel', 'বাতিল')}</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className={LABEL_CLS}>{tr('Card Name *', 'কার্ডের নাম *')}</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Tier', 'ধরন')}</label>
            <select
              value={form.tier}
              onChange={(e) =>
                setForm({ ...form, tier: e.target.value as 'basic' | 'premium' | 'custom' })
              }
              className={INPUT_CLS}
            >
              <option value="basic">Basic</option>
              <option value="premium">Premium</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Price (৳)', 'দাম (৳)')}</label>
            <input
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Background', 'রং')}</label>
            <input
              type="color"
              value={form.bgHex}
              onChange={(e) => setForm({ ...form, bgHex: e.target.value })}
              className="w-full h-[38px] rounded-lg border border-[#CBD5E1] cursor-pointer"
            />
          </div>
          <ImageUrlField
            value={form.image}
            onChange={(image) => setForm({ ...form, image })}
            tr={tr}
            folder="cards"
            className="sm:col-span-2 lg:col-span-4"
          />
          <SubmitButton
            saving={saving}
            editing={Boolean(editingId)}
            editLabel={tr('Save', 'সেভ')}
            addLabel={tr('Add Card', 'যোগ করুন')}
            tr={tr}
          />
        </div>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs font-medium text-[#64748B] bg-[#F8FAFC] border-b border-[#E2E8F0]">
            <tr>
              <th className="py-2.5 px-4">{tr('Design', 'ডিজাইন')}</th>
              <th className="py-2.5 px-3">{tr('Tier', 'ধরন')}</th>
              <th className="py-2.5 px-3">{tr('Price (৳)', 'দাম (৳)')}</th>
              <th className="py-2.5 px-4 text-right">{tr('Actions', 'অ্যাকশন')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {catalog.cardDesigns.map((card: CardDesign) => (
              <tr key={card.id} className="hover:bg-[#F8FAFC]">
                <td className="py-2.5 px-4">
                  <div className="flex items-center gap-3">
                    <ImageThumb src={card.image} alt={card.name} fallbackColor={card.bgHex} />
                    <span className="font-medium text-[#0F172A]">{card.name}</span>
                  </div>
                </td>
                <td className="py-2.5 px-3 text-xs capitalize text-[#475569]">{card.tier}</td>
                <td className="py-2.5 px-3">
                  <input
                    type="number"
                    min={0}
                    defaultValue={card.price}
                    onBlur={(e) =>
                      commitInlineNumber(e.currentTarget, card.price, (val) =>
                        runAdminAction(
                          notify,
                          async () => {
                            await api.adminUpdateCardDesign(card.id, { price: val });
                            await refreshCatalog();
                          },
                          tr('Price updated.', 'দাম আপডেট হয়েছে।')
                        )
                      )
                    }
                    className="w-20 px-2 py-1 text-xs tabular-nums border border-[#CBD5E1] rounded-md"
                  />
                </td>
                <td className="py-2.5 px-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(card)}
                      className="p-1.5 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#E2E8F0] cursor-pointer"
                      aria-label={`Edit ${card.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!await confirmAction(tr(`"${card.name}" will be deleted. This cannot be undone.`, `"${card.name}" মুছে যাবে। এটি আর ফেরত আনা যাবে না।`))) return;
                        const ok = await runAdminAction(
                          notify,
                          async () => {
                            await api.adminDeleteCardDesign(card.id);
                            await refreshCatalog();
                          },
                          tr(`Deleted ${card.name}.`, `${card.name} মুছে ফেলা হয়েছে।`)
                        );
                        if (ok && editingId === card.id) resetForm();
                      }}
                      className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                      aria-label={`Delete ${card.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** The gift box builder's steps exactly as customers see them, fixed steps included. */
function BuilderStepsOverview({
  catalog,
  tr,
  notify,
  refreshCatalog,
  onOpenTab,
  onManageProducts,
  onEditCategory,
}: {
  catalog: PanelProps['catalog'];
  tr: PanelProps['tr'];
  notify: PanelProps['notify'];
  refreshCatalog: PanelProps['refreshCatalog'];
  onOpenTab?: (tab: 'boxes' | 'papers' | 'ribbons' | 'cards') => void;
  onManageProducts?: (slug: string) => void;
  onEditCategory: (slug: string) => void;
}) {
  const steps = buildBuilderSteps(catalog, tr, { includeDisabled: true });
  const [toggling, setToggling] = useState<string | null>(null);

  // Wrap, ribbon and message card can be turned off; the box step is always needed.
  const SETTING_KEY = {
    wrap: 'builderWrapEnabled',
    ribbon: 'builderRibbonEnabled',
    card: 'builderCardEnabled',
  } as const;
  const toggleStep = async (step: BuilderStepDef) => {
    if (step.kind !== 'wrap' && step.kind !== 'ribbon' && step.kind !== 'card') return;
    const turnOn = Boolean(step.off);
    setToggling(step.kind);
    await runAdminAction(
      notify,
      async () => {
        await api.adminUpdateSettings({ [SETTING_KEY[step.kind as 'wrap' | 'ribbon' | 'card']]: turnOn });
        await refreshCatalog();
      },
      turnOn
        ? tr(`"${step.label}" step turned on.`, `"${step.label}" ধাপ চালু হয়েছে।`)
        : tr(`"${step.label}" step turned off. Customers will not see it.`, `"${step.label}" ধাপ বন্ধ হয়েছে। কাস্টমার এটি দেখবে না।`)
    );
    setToggling(null);
  };

  const shownSlugs = new Set(steps.map((s) => s.category).filter(Boolean));
  const waiting = catalog.categories.filter(
    (c) => builderRoleOf(c) !== 'none' && !shownSlugs.has(c.slug)
  );

  const fixedInfo = (step: BuilderStepDef) => {
    switch (step.kind) {
      case 'box':
        return { tab: 'boxes' as const, count: catalog.boxes.length, what: tr('boxes', 'টি বক্স') };
      case 'wrap':
        return { tab: 'papers' as const, count: catalog.wrappingPapers.length, what: tr('papers', 'টি পেপার') };
      case 'ribbon':
        return {
          tab: 'ribbons' as const,
          count: catalog.ribbonTypes.length + catalog.ribbonColors.length + catalog.bowStyles.length,
          what: tr('ribbons, colours & bows', 'টি রিবন, রং ও বো'),
        };
      case 'card':
        return { tab: 'cards' as const, count: catalog.cardDesigns.length, what: tr('card designs', 'টি কার্ড ডিজাইন') };
      default:
        return null;
    }
  };

  return (
    <section className="bg-white border border-[#E2E8F0] rounded-xl p-5">
      <h2 className="text-base font-semibold text-[#0F172A]">{tr('Gift box builder steps', 'গিফট বক্স বিল্ডারের ধাপ')}</h2>
      <p className="text-xs text-[#64748B] mt-0.5">
        {tr(
          'This is the exact order customers see. Use the switch to turn wrapping, ribbon or message card off; the box step is always needed. Category steps follow the category order below.',
          'কাস্টমার ঠিক এই ক্রমে ধাপগুলো দেখে। সুইচ দিয়ে র‍্যাপিং, রিবন বা মেসেজ কার্ড বন্ধ করতে পারবেন; বক্সের ধাপ সবসময় লাগবে। ক্যাটাগরির ধাপ নিচের ক্যাটাগরির ক্রম অনুযায়ী আসে।'
        )}
      </p>

      <ol className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
        {steps.map((step) => {
          const fixed = fixedInfo(step);
          const productCount = step.category
            ? catalog.products.filter((p) => p.category === step.category && p.isAvailable).length
            : 0;
          const canToggle = step.kind === 'wrap' || step.kind === 'ribbon' || step.kind === 'card';
          return (
            <li
              key={`${step.kind}-${step.category ?? step.num}`}
              className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
                step.off
                  ? 'border-dashed border-[#CBD5E1] bg-white opacity-70'
                  : fixed
                  ? 'border-[#E2E8F0] bg-[#F8FAFC]'
                  : 'border-[#BBF7D0] bg-[#F0FDF4]'
              }`}
            >
              <span
                className={`w-7 h-7 shrink-0 rounded-full text-xs font-semibold flex items-center justify-center tabular-nums ${
                  step.off ? 'bg-[#E2E8F0] text-[#64748B]' : 'bg-[#0F172A] text-white'
                }`}
              >
                {step.off ? '–' : step.num}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#0F172A] truncate">{step.label}</p>
                <p className="text-[11px] text-[#64748B] flex items-center gap-1 truncate">
                  {fixed ? (
                    <>
                      <Lock className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {step.off ? tr('Off · customers don’t see it', 'বন্ধ · কাস্টমার দেখবে না') : (
                          <>
                            {tr('Fixed', 'ফিক্সড')}
                            {step.required ? ` · ${tr('required', 'বাধ্যতামূলক')}` : ''} · {fixed.count} {fixed.what}
                          </>
                        )}
                      </span>
                    </>
                  ) : (
                    <span className="truncate">
                      {step.bucket === 'packagingExtras' ? tr('Extras step', 'এক্সট্রা ধাপ') : tr('Gift step', 'গিফট ধাপ')} ·{' '}
                      {productCount} {tr(productCount === 1 ? 'product' : 'products', 'টি পণ্য')}
                    </span>
                  )}
                </p>
              </div>
              {fixed && !step.off && onOpenTab && (
                <button type="button" onClick={() => onOpenTab(fixed.tab)} className={`${BTN_GHOST} !px-2.5 !py-1.5 text-xs`}>
                  {tr('Manage', 'ম্যানেজ')}
                </button>
              )}
              {canToggle && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={!step.off}
                  disabled={toggling !== null}
                  onClick={() => void toggleStep(step)}
                  aria-label={step.off ? tr(`Turn on ${step.label}`, `${step.label} চালু করুন`) : tr(`Turn off ${step.label}`, `${step.label} বন্ধ করুন`)}
                  title={step.off ? tr('Turn on', 'চালু করুন') : tr('Turn off', 'বন্ধ করুন')}
                  className={`relative shrink-0 w-10 h-6 rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait ${
                    step.off ? 'bg-[#CBD5E1]' : 'bg-[#16A34A]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      step.off ? '' : 'translate-x-4'
                    }`}
                  />
                </button>
              )}
              {fixed
                ? null
                : step.category && (
                    <button type="button" onClick={() => onEditCategory(step.category!)} className={`${BTN_GHOST} !px-2.5 !py-1.5 text-xs`}>
                      {tr('Edit', 'এডিট')}
                    </button>
                  )}
            </li>
          );
        })}
      </ol>

      {waiting.length > 0 && (
        <div className="mt-3 rounded-lg border border-dashed border-[#CBD5E1] px-3 py-2.5 text-xs text-[#475569]">
          <span className="font-semibold text-[#0F172A]">{tr('Not showing yet: ', 'এখনো দেখাচ্ছে না: ')}</span>
          {waiting.map((c, i) => (
            <React.Fragment key={c.id}>
              {i > 0 && ', '}
              {onManageProducts ? (
                <button type="button" onClick={() => onManageProducts(c.slug)} className="underline hover:text-[#0F172A] cursor-pointer">
                  {c.name}
                </button>
              ) : (
                c.name
              )}
            </React.Fragment>
          ))}
          {' — '}
          {tr(
            'these builder categories have no available products. Add products and their step appears.',
            'এই ক্যাটাগরিগুলোতে বিক্রিযোগ্য পণ্য নেই। পণ্য যোগ করলেই ধাপ দেখাবে।'
          )}
        </div>
      )}
    </section>
  );
}

export function CategoriesPanel({
  catalog,
  refreshCatalog,
  notify,
  tr,
  productCounts,
  onManageProducts,
  onOpenTab,
}: PanelProps & {
  productCounts?: Map<string, number>;
  onManageProducts?: (slug: string) => void;
  onOpenTab?: (tab: 'boxes' | 'papers' | 'ribbons' | 'cards') => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const emptyForm = { name: '', shortName: '', description: '', builderRole: 'gifts' as CategoryBuilderRole };
  const [form, setForm] = useState(emptyForm);
  const [reordering, setReordering] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const roleOptions: { value: CategoryBuilderRole; label: string; hint: string }[] = [
    {
      value: 'gifts',
      label: tr('Gift step', 'গিফট ধাপ'),
      hint: tr('Its own step before the message card. Products go inside the box.', 'মেসেজ কার্ডের আগে আলাদা ধাপ। পণ্য বক্সের ভেতরে যাবে।'),
    },
    {
      value: 'extras',
      label: tr('Extras step', 'এক্সট্রা ধাপ'),
      hint: tr('A step after the message card for add-ons like bags or tissue.', 'মেসেজ কার্ডের পরে একটি ধাপ, ব্যাগ বা টিস্যুর মতো বাড়তি জিনিসের জন্য।'),
    },
    {
      value: 'none',
      label: tr('Not in builder', 'বিল্ডারে নেই'),
      hint: tr('Shop only. Customers can buy these but not put them in a gift box.', 'শুধু শপে। কেনা যাবে, কিন্তু গিফট বক্সে দেওয়া যাবে না।'),
    },
  ];
  const roleLabel = (role: CategoryBuilderRole) => roleOptions.find((o) => o.value === role)?.label ?? role;

  const startEdit = (cat: ProductCategory) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      shortName: cat.shortName,
      description: cat.description || '',
      builderRole: builderRoleOf(cat),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sortedCategories = [...catalog.categories].sort(
    (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
  );

  // Category order is also the order of the builder steps.
  const moveCategory = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (reordering || target < 0 || target >= sortedCategories.length) return;
    const next = [...sortedCategories];
    [next[index], next[target]] = [next[target], next[index]];
    setReordering(true);
    await runAdminAction(
      notify,
      async () => {
        await Promise.all(
          next
            .map((c, i) => ({ c, order: i + 1 }))
            .filter(({ c, order }) => c.displayOrder !== order)
            .map(({ c, order }) => api.adminUpdateCategory(c.id, { displayOrder: order }))
        );
        await refreshCatalog();
      },
      tr('Order updated.', 'ক্রম আপডেট হয়েছে।')
    );
    setReordering(false);
  };

  return (
    <div className="space-y-6">
      <BuilderStepsOverview
        catalog={catalog}
        tr={tr}
        notify={notify}
        refreshCatalog={refreshCatalog}
        onOpenTab={onOpenTab}
        onManageProducts={onManageProducts}
        onEditCategory={(slug) => {
          const cat = catalog.categories.find((c) => c.slug === slug);
          if (cat) startEdit(cat);
        }}
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving) return;

          setSaving(true);
          try {
            if (editingId) {
              await api.adminUpdateCategory(editingId, {
                name: form.name.trim(),
                shortName: form.shortName.trim(),
                description: form.description.trim(),
                builderRole: form.builderRole,
              });
              notify(tr('Category updated.', 'ক্যাটাগরি আপডেট হয়েছে।'), 'success');
            } else {
              await api.adminCreateCategory({
                ...form,
                name: form.name.trim(),
                shortName: form.shortName.trim(),
                slug: slugify(form.name),
                displayOrder: catalog.categories.length + 1,
                isActive: true,
              });
              notify(
                tr(
                  'Category added and synced to the sidebar.',
                  'ক্যাটাগরি যোগ হয়েছে এবং সাইডবারে যুক্ত হয়েছে।'
                ),
                'success'
              );
            }
            await refreshCatalog();
            resetForm();
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Error saving category.', 'error');
          } finally {
            setSaving(false);
          }
        }}
        className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              {editingId
                ? tr('Edit Category', 'ক্যাটাগরি সম্পাদনা করুন')
                : tr('Add Category', 'নতুন ক্যাটাগরি যোগ করুন')}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {tr(
                'Every category automatically appears in the sidebar so you can add and manage its products directly.',
                'প্রতিটি ক্যাটাগরি স্বয়ংক্রিয়ভাবে সাইডবারে দেখাবে, যেখান থেকে সরাসরি পণ্য যোগ ও পরিচালনা করতে পারবেন।'
              )}
            </p>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className={BTN_GHOST}>
              <X className="w-4 h-4" />
              <span>{tr('Cancel', 'বাতিল')}</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className={LABEL_CLS}>{tr('Category Name *', 'ক্যাটাগরির নাম *')}</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Short Name *', 'সংক্ষিপ্ত নাম *')}</label>
            <input
              required
              value={form.shortName}
              onChange={(e) => setForm({ ...form, shortName: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL_CLS}>{tr('Description (optional)', 'বিবরণ (ঐচ্ছিক)')}</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className={LABEL_CLS}>{tr('Gift box builder', 'গিফট বক্স বিল্ডার')}</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup">
              {roleOptions.map((opt) => {
                const active = form.builderRole === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setForm({ ...form, builderRole: opt.value })}
                    className={`text-left rounded-lg border px-3 py-2.5 transition-colors cursor-pointer ${
                      active ? 'border-[#0F172A] bg-[#F8FAFC] ring-1 ring-[#0F172A]' : 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span className="block text-sm font-semibold text-[#0F172A]">{opt.label}</span>
                    <span className="block text-xs text-[#64748B] mt-0.5 leading-snug">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid lg:col-start-4">
            <SubmitButton
              saving={saving}
              editing={Boolean(editingId)}
              editLabel={tr('Save Changes', 'আপডেট করুন')}
              addLabel={tr('Add Category', 'যোগ করুন')}
              tr={tr}
            />
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedCategories.map((cat: ProductCategory, index: number) => {
          const role = builderRoleOf(cat);
          const count =
            productCounts?.get(cat.slug) ??
            catalog.products.filter((p) => p.category === cat.slug).length;

          return (
            <div
              key={cat.id}
              className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#0F172A] truncate">{cat.name}</p>
                    <p className="text-xs text-[#64748B] mt-0.5 truncate">{cat.slug}</p>
                    <span
                      className={`inline-block mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        role === 'gifts'
                          ? 'bg-[#DCFCE7] text-[#166534]'
                          : role === 'extras'
                          ? 'bg-[#E0E7FF] text-[#3730A3]'
                          : 'bg-[#F1F5F9] text-[#475569]'
                      }`}
                    >
                      {roleLabel(role)}
                    </span>
                    {cat.description && (
                      <p className="text-xs text-[#475569] mt-1.5 line-clamp-2">{cat.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={reordering || index === 0}
                    onClick={() => moveCategory(index, -1)}
                    className="p-1.5 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#E2E8F0] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label={tr(`Move ${cat.name} up`, `${cat.name} উপরে নিন`)}
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={reordering || index === sortedCategories.length - 1}
                    onClick={() => moveCategory(index, 1)}
                    className="p-1.5 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#E2E8F0] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label={tr(`Move ${cat.name} down`, `${cat.name} নিচে নিন`)}
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    className="p-1.5 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#E2E8F0] cursor-pointer"
                    aria-label={`Edit ${cat.name}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        !await confirmAction(
                          tr(
                            `Category "${cat.name}" will be deleted. This cannot be undone.`,
                            `"${cat.name}" ক্যাটাগরি মুছে যাবে। এটি আর ফেরত আনা যাবে না।`
                          )
                        )
                      )
                        return;
                      // Backend refuses (409) when the category still has products.
                      const ok = await runAdminAction(
                        notify,
                        async () => {
                          await api.adminDeleteCategory(cat.id);
                          await refreshCatalog();
                        },
                        tr(
                          `Category "${cat.name}" removed from sidebar.`,
                          `"${cat.name}" ক্যাটাগরি সাইডবার থেকে সরানো হয়েছে।`
                        )
                      );
                      if (ok && editingId === cat.id) resetForm();
                    }}
                    className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748B] tabular-nums">
                  {count} {tr(count === 1 ? 'product' : 'products', 'টি পণ্য')}
                </span>
                {onManageProducts && (
                  <button
                    type="button"
                    onClick={() => onManageProducts(cat.slug)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] bg-[#F8FAFC] hover:bg-[#E2E8F0] border border-[#CBD5E1] rounded-lg transition-colors cursor-pointer"
                  >
                    <span>
                      {count === 0
                        ? tr('Add Products', 'পণ্য যোগ করুন')
                        : tr('Manage Products', 'পণ্য দেখুন')}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Coupon end dates are whole days in Bangladesh time: the coupon works until 23:59 that day. */
const COUPON_TZ = 'Asia/Dhaka';
function couponDateInput(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: COUPON_TZ });
}
function couponDateToIso(date: string): string | null {
  return date ? `${date}T23:59:59+06:00` : null;
}
function couponIsExpired(cpn: Coupon): boolean {
  return Boolean(cpn.expiresAt && new Date(cpn.expiresAt).getTime() < Date.now());
}

export function CouponsPanel({
  coupons,
  onDataChanged,
  notify,
  tr,
}: Pick<PanelProps, 'notify' | 'tr'> & {
  coupons: Coupon[];
  onDataChanged: () => Promise<void>;
}) {
  const emptyCoupon = {
    code: '',
    type: 'percent' as 'percent' | 'fixed',
    value: 10,
    minSubtotal: 1000,
    description: '',
    endDate: '',
    usageLimit: '',
  };
  const [saving, setSaving] = useState(false);
  const [newCoupon, setNewCoupon] = useState(emptyCoupon);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ endDate: '', usageLimit: '' });
  const [busyId, setBusyId] = useState<string | null>(null);
  const today = new Date().toLocaleDateString('en-CA', { timeZone: COUPON_TZ });

  const dateLabel = (iso: string) =>
    new Date(iso).toLocaleDateString(tr('en-GB', 'bn-BD'), {
      timeZone: COUPON_TZ,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const updateCoupon = async (cpn: Coupon, patch: Partial<Coupon>, okMsg: string) => {
    setBusyId(cpn.id);
    const ok = await runAdminAction(
      notify,
      async () => {
        await api.adminUpdateCoupon(cpn.id, patch);
        await onDataChanged();
      },
      okMsg
    );
    setBusyId(null);
    return ok;
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving) return;
          setSaving(true);
          const limit = Number(newCoupon.usageLimit);
          const ok = await runAdminAction(
            notify,
            async () => {
              await api.adminCreateCoupon({
                code: newCoupon.code,
                type: newCoupon.type,
                value: newCoupon.value,
                minSubtotal: newCoupon.minSubtotal,
                description: newCoupon.description,
                expiresAt: couponDateToIso(newCoupon.endDate),
                usageLimit: newCoupon.usageLimit && limit >= 1 ? Math.round(limit) : null,
              });
              await onDataChanged();
            },
            tr('Coupon created.', 'কুপন তৈরি হয়েছে।')
          );
          setSaving(false);
          if (ok) setNewCoupon(emptyCoupon);
        }}
        className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-end">
          <div>
            <label className={LABEL_CLS}>{tr('Code *', 'কোড *')}</label>
            <input
              required
              value={newCoupon.code}
              onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              placeholder="SAVE10"
              className={`${INPUT_CLS} uppercase`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Type', 'ধরন')}</label>
            <select
              value={newCoupon.type}
              onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as 'percent' | 'fixed' })}
              className={INPUT_CLS}
            >
              <option value="percent">Percent %</option>
              <option value="fixed">Fixed ৳</option>
            </select>
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Value', 'মান')}</label>
            <input
              required
              type="number"
              min={0}
              value={newCoupon.value}
              onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Min Order (৳)', 'সর্বনিম্ন অর্ডার (৳)')}</label>
            <input
              required
              type="number"
              min={0}
              value={newCoupon.minSubtotal}
              onChange={(e) => setNewCoupon({ ...newCoupon, minSubtotal: Number(e.target.value) })}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Ends on (optional)', 'শেষ তারিখ (ঐচ্ছিক)')}</label>
            <input
              type="date"
              min={today}
              value={newCoupon.endDate}
              onChange={(e) => setNewCoupon({ ...newCoupon, endDate: e.target.value })}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>{tr('Max uses (optional)', 'সর্বোচ্চ ব্যবহার (ঐচ্ছিক)')}</label>
            <input
              type="number"
              min={1}
              value={newCoupon.usageLimit}
              onChange={(e) => setNewCoupon({ ...newCoupon, usageLimit: e.target.value })}
              placeholder={tr('No limit', 'সীমা নেই')}
              className={`${INPUT_CLS} tabular-nums`}
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#64748B]">
            {tr(
              'After the end date the coupon stops giving a discount, but it stays in this list. You can give it a new date any time.',
              'শেষ তারিখের পরে কুপনে আর ছাড় পাওয়া যাবে না, তবে কুপনটি এই তালিকায় থেকে যাবে। যেকোনো সময় নতুন তারিখ দিতে পারবেন।'
            )}
          </p>
          <SubmitButton saving={saving} editing={false} editLabel="" addLabel={tr('Create', 'তৈরি করুন')} tr={tr} />
        </div>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#F1F5F9]">
        {coupons.length === 0 && (
          <p className="p-4 text-sm text-[#64748B]">{tr('No coupons yet.', 'এখনো কোনো কুপন নেই।')}</p>
        )}
        {coupons.map((cpn) => {
          const expired = couponIsExpired(cpn);
          const usedUp = cpn.usageLimit != null && cpn.usageCount >= cpn.usageLimit;
          const status = !cpn.isActive
            ? { label: tr('Off', 'বন্ধ'), cls: 'bg-[#F1F5F9] text-[#475569]' }
            : expired
            ? { label: tr('Expired', 'মেয়াদ শেষ'), cls: 'bg-[#FEE2E2] text-[#991B1B]' }
            : usedUp
            ? { label: tr('Used up', 'ব্যবহার শেষ'), cls: 'bg-[#FEF3C7] text-[#92400E]' }
            : { label: tr('Active', 'চালু'), cls: 'bg-[#DCFCE7] text-[#166534]' };
          const editing = editingId === cpn.id;
          const busy = busyId === cpn.id;

          return (
            <div key={cpn.id} className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                    {cpn.code}
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${status.cls}`}>{status.label}</span>
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                    {cpn.type === 'percent' ? `${cpn.value}% off` : `${formatBDT(cpn.value)} off`} · Min{' '}
                    {formatBDT(cpn.minSubtotal)} · {tr('Used', 'ব্যবহার')} {cpn.usageCount}
                    {cpn.usageLimit != null ? ` / ${cpn.usageLimit}` : ''}×
                  </p>
                  <p className={`text-xs mt-0.5 ${expired ? 'text-[#991B1B] font-medium' : 'text-[#64748B]'}`}>
                    {cpn.expiresAt
                      ? expired
                        ? tr(`Ended on ${dateLabel(cpn.expiresAt)}`, `${dateLabel(cpn.expiresAt)} তারিখে শেষ হয়েছে`)
                        : tr(`Works until ${dateLabel(cpn.expiresAt)}`, `${dateLabel(cpn.expiresAt)} পর্যন্ত চলবে`)
                      : tr('No end date', 'কোনো শেষ তারিখ নেই')}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={cpn.isActive}
                    disabled={busy}
                    onClick={() =>
                      void updateCoupon(
                        cpn,
                        { isActive: !cpn.isActive },
                        cpn.isActive ? tr(`${cpn.code} turned off.`, `${cpn.code} বন্ধ হয়েছে।`) : tr(`${cpn.code} turned on.`, `${cpn.code} চালু হয়েছে।`)
                      )
                    }
                    aria-label={cpn.isActive ? tr(`Turn off ${cpn.code}`, `${cpn.code} বন্ধ করুন`) : tr(`Turn on ${cpn.code}`, `${cpn.code} চালু করুন`)}
                    className={`relative shrink-0 w-10 h-6 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                      cpn.isActive ? 'bg-[#16A34A]' : 'bg-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        cpn.isActive ? 'translate-x-4' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editing) {
                        setEditingId(null);
                        return;
                      }
                      setEditingId(cpn.id);
                      setEditDraft({
                        endDate: couponDateInput(cpn.expiresAt),
                        usageLimit: cpn.usageLimit != null ? String(cpn.usageLimit) : '',
                      });
                    }}
                    className="p-1.5 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#E2E8F0] cursor-pointer"
                    aria-label={tr(`Edit ${cpn.code}`, `${cpn.code} এডিট করুন`)}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!await confirmAction(tr(`Coupon "${cpn.code}" will be deleted. This cannot be undone.`, `"${cpn.code}" কুপন মুছে যাবে। এটি আর ফেরত আনা যাবে না।`))) return;
                      await runAdminAction(
                        notify,
                        async () => {
                          await api.adminDeleteCoupon(cpn.id);
                          await onDataChanged();
                        },
                        tr(`Coupon ${cpn.code} deleted.`, `${cpn.code} কুপন মুছে ফেলা হয়েছে।`)
                      );
                    }}
                    className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                    aria-label={tr(`Delete coupon ${cpn.code}`, `${cpn.code} কুপন মুছুন`)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {editing && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const limit = Number(editDraft.usageLimit);
                    const ok = await updateCoupon(
                      cpn,
                      {
                        expiresAt: couponDateToIso(editDraft.endDate),
                        usageLimit: editDraft.usageLimit && limit >= 1 ? Math.round(limit) : null,
                      },
                      tr(`${cpn.code} updated.`, `${cpn.code} আপডেট হয়েছে।`)
                    );
                    if (ok) setEditingId(null);
                  }}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end"
                >
                  <div>
                    <label className={LABEL_CLS}>{tr('Ends on', 'শেষ তারিখ')}</label>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={editDraft.endDate}
                        onChange={(e) => setEditDraft({ ...editDraft, endDate: e.target.value })}
                        className={`${INPUT_CLS} tabular-nums`}
                      />
                      {editDraft.endDate && (
                        <button type="button" onClick={() => setEditDraft({ ...editDraft, endDate: '' })} className={BTN_GHOST}>
                          {tr('No end', 'শেষ নেই')}
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className={LABEL_CLS}>{tr('Max uses', 'সর্বোচ্চ ব্যবহার')}</label>
                    <input
                      type="number"
                      min={1}
                      value={editDraft.usageLimit}
                      onChange={(e) => setEditDraft({ ...editDraft, usageLimit: e.target.value })}
                      placeholder={tr('No limit', 'সীমা নেই')}
                      className={`${INPUT_CLS} tabular-nums`}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setEditingId(null)} className={BTN_GHOST}>
                      {tr('Cancel', 'বাতিল')}
                    </button>
                    <button type="submit" disabled={busy} className={BTN_PRIMARY}>
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      {tr('Save', 'সেভ')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

