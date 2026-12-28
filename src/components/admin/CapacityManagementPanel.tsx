'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Box,
  Check,
  Package,
  RefreshCw,
  Save,
  Search,
} from 'lucide-react';
import { api } from '@/lib/api';
import { isValidImageUrl } from '@/lib/safeUrl';
import {
  formatDimsCm,
  formatWeight,
  getBoxPhysicalSpecs,
  getVariantPhysicalSpecs,
  isProductInternalPackaging,
  type CapacityReport,
} from '@/lib/capacityEngine';
import type { CatalogSnapshot, GiftBoxItem, Product, ProductVariant } from '@/types';

type SubTab = 'boxes' | 'products' | 'reports';

export const CapacityManagementPanel = memo(function CapacityManagementPanel({
  catalog,
  onCatalogUpdated,
  notify,
}: {
  catalog: CatalogSnapshot;
  onCatalogUpdated: () => Promise<void>;
  notify: (message: string, tone?: 'default' | 'success' | 'error') => void;
}) {
  const [subTab, setSubTab] = useState<SubTab>('boxes');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [report, setReport] = useState<CapacityReport | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [productQuery, setProductQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Local editable drafts so admins can tweak numbers smoothly before saving.
  // Ids with unsaved edits are tracked so a catalog refresh (e.g. after saving a
  // different card) doesn't wipe them.
  const [boxDrafts, setBoxDraftsState] = useState<Record<string, GiftBoxItem>>({});
  const [productDrafts, setProductDraftsState] = useState<Record<string, Product>>({});
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  const dirtyBoxIds = useRef(new Set<string>());
  const dirtyProductIds = useRef(new Set<string>());

  const setBoxDrafts = useCallback(
    (updater: (prev: Record<string, GiftBoxItem>) => Record<string, GiftBoxItem>) => {
      setBoxDraftsState((prev) => {
        const next = updater(prev);
        for (const id of Object.keys(next)) {
          if (next[id] !== prev[id]) dirtyBoxIds.current.add(id);
        }
        return next;
      });
    },
    []
  );

  const setProductDrafts = useCallback(
    (updater: (prev: Record<string, Product>) => Record<string, Product>) => {
      setProductDraftsState((prev) => {
        const next = updater(prev);
        for (const id of Object.keys(next)) {
          if (next[id] !== prev[id]) dirtyProductIds.current.add(id);
        }
        return next;
      });
    },
    []
  );

  useEffect(() => {
    const builtBoxes: Record<string, GiftBoxItem> = {};
    for (const b of catalog.boxes) {
      const specs = getBoxPhysicalSpecs(b);
      builtBoxes[b.id] = {
        ...b,
        internalDimensions: { ...specs.internalDimensions },
        maxWeightKg: specs.maxWeightKg,
        maxCapacityUnits: specs.maxCapacityUnits,
        boxType: specs.boxType,
      };
    }
    setBoxDraftsState((prev) => {
      const merged: Record<string, GiftBoxItem> = {};
      for (const id of Object.keys(builtBoxes)) {
        merged[id] = dirtyBoxIds.current.has(id) && prev[id] ? prev[id] : builtBoxes[id];
      }
      return merged;
    });

    const nextProds: Record<string, Product> = {};
    for (const p of catalog.products) {
      const internal = isProductInternalPackaging(p);
      nextProds[p.id] = {
        ...p,
        isInternalPackaging: internal,
        variants: p.variants.map((v) => {
          const vs = getVariantPhysicalSpecs(p, v);
          return {
            ...v,
            dimensionsCm: { ...vs.dimensionsCm },
            weightGrams: vs.weightGrams,
            packingUnits: vs.packingUnits,
            rotationAllowed: vs.rotationAllowed,
            compatibleBoxIds: [...vs.compatibleBoxIds],
          };
        }),
      };
    }
    setProductDraftsState((prev) => {
      const merged: Record<string, Product> = {};
      for (const id of Object.keys(nextProds)) {
        merged[id] = dirtyProductIds.current.has(id) && prev[id] ? prev[id] : nextProds[id];
      }
      return merged;
    });
  }, [catalog]);

  const loadReport = useCallback(async () => {
    setLoadingReport(true);
    try {
      const data = await api.adminCapacityReport();
      setReport(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load capacity report.', 'error');
    } finally {
      setLoadingReport(false);
    }
  }, [notify]);

  useEffect(() => {
    if (subTab === 'reports') {
      loadReport();
    }
  }, [subTab, loadReport]);

  const handleSaveBox = async (boxId: string) => {
    const draft = boxDrafts[boxId];
    if (!draft) return;
    setSavingId(boxId);
    try {
      await api.adminUpdateBox(boxId, {
        name: draft.name,
        boxType: draft.boxType,
        basePrice: Number(draft.basePrice) || 0,
        stock: Number(draft.stock) || 0,
        internalDimensions: {
          length: Math.max(1, Number(draft.internalDimensions?.length) || 1),
          width: Math.max(1, Number(draft.internalDimensions?.width) || 1),
          height: Math.max(1, Number(draft.internalDimensions?.height) || 1),
        },
        maxWeightKg: Math.max(0.1, Number(draft.maxWeightKg) || 0.5),
        maxCapacityUnits: Math.max(1, Math.round(Number(draft.maxCapacityUnits) || 1)),
        isAvailable: draft.isAvailable,
      });
      // Saved: let the refreshed catalog replace this draft.
      dirtyBoxIds.current.delete(boxId);
      await onCatalogUpdated();
      notify(`Saved physical specs for ${draft.name}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save box.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const updateVariantField = <K extends keyof ProductVariant>(
    productId: string,
    variantId: string,
    field: K,
    value: ProductVariant[K]
  ) => {
    setProductDrafts((prev) => {
      const prod = prev[productId];
      if (!prod) return prev;
      return {
        ...prev,
        [productId]: {
          ...prod,
          variants: prod.variants.map((v) => (v.id === variantId ? { ...v, [field]: value } : v)),
        },
      };
    });
  };

  const toggleVariantBoxCompat = (productId: string, variantId: string, boxId: string) => {
    setProductDrafts((prev) => {
      const prod = prev[productId];
      if (!prod) return prev;
      const allBoxIds = catalog.boxes.map((b) => b.id);
      return {
        ...prev,
        [productId]: {
          ...prod,
          variants: prod.variants.map((v) => {
            if (v.id !== variantId) return v;
            if (boxId === 'all') {
              return { ...v, compatibleBoxIds: ['all'] };
            }
            const current = v.compatibleBoxIds?.includes('all')
              ? [...allBoxIds]
              : [...(v.compatibleBoxIds || [])];
            const exists = current.includes(boxId);
            const next = exists ? current.filter((id) => id !== boxId) : [...current, boxId];
            return {
              ...v,
              compatibleBoxIds: next.length === allBoxIds.length ? ['all'] : next,
            };
          }),
        },
      };
    });
  };

  const handleSaveProduct = async (productId: string) => {
    const draft = productDrafts[productId];
    if (!draft) return;
    setSavingId(productId);
    try {
      const firstVariant = draft.variants[0];
      await api.adminUpdateProduct(productId, {
        isInternalPackaging: draft.isInternalPackaging,
        isAvailable: draft.isAvailable,
        dimensionsCm: firstVariant?.dimensionsCm,
        weightGrams: firstVariant?.weightGrams,
        packingUnits: firstVariant?.packingUnits,
        rotationAllowed: firstVariant?.rotationAllowed,
        compatibleBoxIds: firstVariant?.compatibleBoxIds,
        variants: draft.variants.map((v) => ({
          ...v,
          dimensionsCm: {
            length: Math.max(0.1, Number(v.dimensionsCm?.length) || 1),
            width: Math.max(0.1, Number(v.dimensionsCm?.width) || 1),
            height: Math.max(0.1, Number(v.dimensionsCm?.height) || 1),
          },
          weightGrams: Math.max(0, Math.round(Number(v.weightGrams) || 0)),
          // 0.5 steps are allowed, so don't round.
          packingUnits: draft.isInternalPackaging ? Math.max(0, Number(v.packingUnits) || 0) : 0,
          rotationAllowed: Boolean(v.rotationAllowed),
          compatibleBoxIds:
            v.compatibleBoxIds && v.compatibleBoxIds.length > 0 ? v.compatibleBoxIds : ['all'],
        })),
      });
      dirtyProductIds.current.delete(productId);
      await onCatalogUpdated();
      notify(`Saved packing specs & compatibility for ${draft.name}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save product specs.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return catalog.products.filter((p) => {
      const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [catalog.products, productQuery, selectedCategory]);

  return (
    <div className="space-y-6">
      {/* Header & Sub-tabs */}
      <div className="bg-white border border-[#E7DDD5] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#231F20]">
            Gift Box Capacity &amp; Packing Management
          </h2>
          <p className="text-xs text-[#6F6561] mt-0.5">
            Configure internal box dimensions (cm), max weight (kg), packing units, rotation rules, and variant compatibility.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#FAF6F2] p-1 rounded-xl border border-[#E7DDD5] shrink-0 overflow-x-auto">
          {[
            { id: 'boxes' as SubTab, label: 'Boxes', icon: Box },
            { id: 'products' as SubTab, label: 'Products & Matrix', icon: Package },
            { id: 'reports' as SubTab, label: 'Reports', icon: BarChart3 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                subTab === id
                  ? 'bg-[#231F20] text-white'
                  : 'text-[#5A514D] hover:bg-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ============ SUB-TAB: BOX DIMENSIONS ============ */}
      {subTab === 'boxes' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {catalog.boxes.map((box) => {
              const draft = boxDrafts[box.id] || box;
              const specs = getBoxPhysicalSpecs(draft);
              return (
                <div
                  key={box.id}
                  className="bg-white border border-[#E7DDD5] rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    {isValidImageUrl(box.image) ? (
                      <img
                        src={box.image.trim()}
                        alt={box.name}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-xl object-cover border border-[#EFE7DF] shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl border border-[#EFE7DF] bg-[#FAF6F2] flex items-center justify-center shrink-0">
                        <Box className="w-5 h-5 text-[#B8ACA6]" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <input
                        value={draft.name}
                        onChange={(e) =>
                          setBoxDrafts((prev) => ({
                            ...prev,
                            [box.id]: { ...draft, name: e.target.value },
                          }))
                        }
                        className="w-full text-sm font-semibold text-[#231F20] bg-transparent border-b border-transparent hover:border-[#E7DDD5] focus:border-[#B86B77] focus:outline-none"
                      />
                      <p className="text-[0.6875rem] text-[#6F6561] mt-0.5 tabular-nums">
                        Current: {formatDimsCm(specs.internalDimensions)} · Max {specs.maxWeightKg} kg · {specs.maxCapacityUnits} units
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-[0.6875rem] font-medium text-[#5A514D] shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.isAvailable}
                        onChange={(e) =>
                          setBoxDrafts((prev) => ({
                            ...prev,
                            [box.id]: { ...draft, isAvailable: e.target.checked },
                          }))
                        }
                        className="accent-[#B86B77]"
                      />
                      Active
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    <label className="block">
                      <span className="text-[0.625rem] font-medium text-[#6F6561]">Internal Length (cm)</span>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        value={draft.internalDimensions?.length ?? specs.internalDimensions.length}
                        onChange={(e) =>
                          setBoxDrafts((prev) => ({
                            ...prev,
                            [box.id]: {
                              ...draft,
                              internalDimensions: {
                                ...specs.internalDimensions,
                                length: Number(e.target.value),
                              },
                            },
                          }))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E7DDD5] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[0.625rem] font-medium text-[#6F6561]">Internal Width (cm)</span>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        value={draft.internalDimensions?.width ?? specs.internalDimensions.width}
                        onChange={(e) =>
                          setBoxDrafts((prev) => ({
                            ...prev,
                            [box.id]: {
                              ...draft,
                              internalDimensions: {
                                ...specs.internalDimensions,
                                width: Number(e.target.value),
                              },
                            },
                          }))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E7DDD5] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[0.625rem] font-medium text-[#6F6561]">Internal Height (cm)</span>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        value={draft.internalDimensions?.height ?? specs.internalDimensions.height}
                        onChange={(e) =>
                          setBoxDrafts((prev) => ({
                            ...prev,
                            [box.id]: {
                              ...draft,
                              internalDimensions: {
                                ...specs.internalDimensions,
                                height: Number(e.target.value),
                              },
                            },
                          }))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E7DDD5] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[0.625rem] font-medium text-[#6F6561]">Max Weight (kg)</span>
                      <input
                        type="number"
                        step="0.05"
                        min="0.1"
                        value={draft.maxWeightKg ?? specs.maxWeightKg}
                        onChange={(e) =>
                          setBoxDrafts((prev) => ({
                            ...prev,
                            [box.id]: { ...draft, maxWeightKg: Number(e.target.value) },
                          }))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E7DDD5] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[0.625rem] font-medium text-[#6F6561]">Max Packing Units</span>
                      <input
                        type="number"
                        min="1"
                        value={draft.maxCapacityUnits ?? specs.maxCapacityUnits}
                        onChange={(e) =>
                          setBoxDrafts((prev) => ({
                            ...prev,
                            [box.id]: { ...draft, maxCapacityUnits: Number(e.target.value) },
                          }))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E7DDD5] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[0.625rem] font-medium text-[#6F6561]">Box Type</span>
                      <select
                        value={draft.boxType || specs.boxType}
                        onChange={(e) =>
                          setBoxDrafts((prev) => ({
                            ...prev,
                            [box.id]: {
                              ...draft,
                              boxType: e.target.value as GiftBoxItem['boxType'],
                            },
                          }))
                        }
                        className="mt-1 w-full px-2 py-1.5 rounded-lg border border-[#E7DDD5] bg-[#FAF6F2]"
                      >
                        <option value="Rigid">Rigid</option>
                        <option value="Corrugated">Corrugated</option>
                        <option value="Magnetic">Magnetic</option>
                        <option value="Custom">Custom</option>
                      </select>
                    </label>
                  </div>

                  <div className="pt-2 border-t border-[#F0E8E1] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-xs">
                      <label className="inline-flex items-center gap-1.5 text-[#6F6561]">
                        Price ৳
                        <input
                          type="number"
                          min="0"
                          value={draft.basePrice}
                          onChange={(e) =>
                            setBoxDrafts((prev) => ({
                              ...prev,
                              [box.id]: { ...draft, basePrice: Number(e.target.value) },
                            }))
                          }
                          className="w-16 px-2 py-1 rounded border border-[#E7DDD5] tabular-nums text-[#231F20]"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[#6F6561]">
                        Stock
                        <input
                          type="number"
                          min="0"
                          value={draft.stock}
                          onChange={(e) =>
                            setBoxDrafts((prev) => ({
                              ...prev,
                              [box.id]: { ...draft, stock: Number(e.target.value) },
                            }))
                          }
                          className="w-16 px-2 py-1 rounded border border-[#E7DDD5] tabular-nums text-[#231F20]"
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      disabled={savingId === box.id}
                      onClick={() => handleSaveBox(box.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#231F20] hover:bg-[#B86B77] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingId === box.id ? 'Saving…' : 'Save Box'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============ SUB-TAB: PRODUCTS & COMPATIBILITY MATRIX ============ */}
      {subTab === 'products' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E7DDD5] rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A7E79] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Search products to edit dimensions, weight, units, or compatible boxes…"
                className="w-full pl-9 pr-3 py-2 text-xs border border-[#E7DDD5] rounded-lg"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 text-xs border border-[#E7DDD5] rounded-lg bg-[#FAF6F2]"
            >
              <option value="all">All Categories</option>
              {catalog.categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {filteredProducts.slice(0, 40).map((product) => {
              const draft = productDrafts[product.id] || product;
              const isOpen = expandedProductId === product.id;
              const firstSpecs = getVariantPhysicalSpecs(draft, draft.variants[0] || product.variants[0]);
              return (
                <div
                  key={product.id}
                  className="bg-white border border-[#E7DDD5] rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedProductId(isOpen ? null : product.id)}
                    className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[#FCF9F6] cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#231F20] truncate">
                        {product.name}{' '}
                        <span className="text-[0.6875rem] font-normal text-[#8A756E]">
                          ({product.category} · {draft.variants.length} variant{draft.variants.length === 1 ? '' : 's'})
                        </span>
                      </p>
                      <p className="text-[0.6875rem] text-[#6F6561] tabular-nums mt-0.5">
                        {firstSpecs.isInternalPackaging
                          ? `${formatDimsCm(firstSpecs.dimensionsCm)} · ${formatWeight(firstSpecs.weightGrams)} · ${firstSpecs.packingUnits} units`
                          : 'External packaging (0 internal space units)'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#FAF6F2] border border-[#E7DDD5] text-[0.6875rem] font-medium text-[#5A514D]">
                      {isOpen ? 'Close' : 'Edit Specs'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#EFE7DF] p-4 bg-[#FCF9F6] space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <label className="inline-flex items-center gap-1.5 text-[#3C3532] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(draft.isInternalPackaging)}
                              onChange={(e) =>
                                setProductDrafts((prev) => ({
                                  ...prev,
                                  [product.id]: { ...draft, isInternalPackaging: e.target.checked },
                                }))
                              }
                              className="accent-[#B86B77]"
                            />
                            Takes internal box space (uncheck for external wrap/ribbon/tag)
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-[#3C3532] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.isAvailable}
                              onChange={(e) =>
                                setProductDrafts((prev) => ({
                                  ...prev,
                                  [product.id]: { ...draft, isAvailable: e.target.checked },
                                }))
                              }
                              className="accent-[#B86B77]"
                            />
                            Available
                          </label>
                        </div>

                        <button
                          type="button"
                          disabled={savingId === product.id}
                          onClick={() => handleSaveProduct(product.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#231F20] hover:bg-[#B86B77] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {savingId === product.id ? 'Saving…' : 'Save Product Specs'}
                        </button>
                      </div>

                      {draft.variants.map((variant) => {
                        const vs = getVariantPhysicalSpecs(draft, variant);
                        const isAll = vs.compatibleBoxIds.includes('all');
                        return (
                          <div
                            key={variant.id}
                            className="bg-white border border-[#E7DDD5] rounded-xl p-3.5 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-[#231F20]">
                                Variant: {variant.label}{' '}
                                <span className="font-normal text-[#6F6561]">(Stock: {variant.stock})</span>
                              </p>
                              <label className="inline-flex items-center gap-1.5 text-[0.6875rem] text-[#5A514D] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(variant.rotationAllowed ?? vs.rotationAllowed)}
                                  onChange={(e) =>
                                    updateVariantField(product.id, variant.id, 'rotationAllowed', e.target.checked)
                                  }
                                  className="accent-[#B86B77]"
                                />
                                Rotation allowed (3D fit)
                              </label>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2 text-xs">
                              <label className="block">
                                <span className="text-[0.625rem] text-[#6F6561]">Length (cm)</span>
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0.1"
                                  value={variant.dimensionsCm?.length ?? vs.dimensionsCm.length}
                                  onChange={(e) =>
                                    updateVariantField(product.id, variant.id, 'dimensionsCm', {
                                      ...vs.dimensionsCm,
                                      length: Number(e.target.value),
                                    })
                                  }
                                  className="mt-0.5 w-full px-2 py-1 rounded border border-[#E7DDD5] tabular-nums"
                                />
                              </label>
                              <label className="block">
                                <span className="text-[0.625rem] text-[#6F6561]">Width (cm)</span>
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0.1"
                                  value={variant.dimensionsCm?.width ?? vs.dimensionsCm.width}
                                  onChange={(e) =>
                                    updateVariantField(product.id, variant.id, 'dimensionsCm', {
                                      ...vs.dimensionsCm,
                                      width: Number(e.target.value),
                                    })
                                  }
                                  className="mt-0.5 w-full px-2 py-1 rounded border border-[#E7DDD5] tabular-nums"
                                />
                              </label>
                              <label className="block">
                                <span className="text-[0.625rem] text-[#6F6561]">Height (cm)</span>
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0.1"
                                  value={variant.dimensionsCm?.height ?? vs.dimensionsCm.height}
                                  onChange={(e) =>
                                    updateVariantField(product.id, variant.id, 'dimensionsCm', {
                                      ...vs.dimensionsCm,
                                      height: Number(e.target.value),
                                    })
                                  }
                                  className="mt-0.5 w-full px-2 py-1 rounded border border-[#E7DDD5] tabular-nums"
                                />
                              </label>
                              <label className="block">
                                <span className="text-[0.625rem] text-[#6F6561]">Weight (g)</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={variant.weightGrams ?? vs.weightGrams}
                                  onChange={(e) =>
                                    updateVariantField(product.id, variant.id, 'weightGrams', Number(e.target.value))
                                  }
                                  className="mt-0.5 w-full px-2 py-1 rounded border border-[#E7DDD5] tabular-nums"
                                />
                              </label>
                              <label className="block">
                                <span className="text-[0.625rem] text-[#6F6561]">Packing Units</span>
                                <input
                                  type="number"
                                  min="0"
                                  disabled={!draft.isInternalPackaging}
                                  value={draft.isInternalPackaging ? variant.packingUnits ?? vs.packingUnits : 0}
                                  onChange={(e) =>
                                    updateVariantField(product.id, variant.id, 'packingUnits', Number(e.target.value))
                                  }
                                  className="mt-0.5 w-full px-2 py-1 rounded border border-[#E7DDD5] tabular-nums disabled:bg-[#F3ECE6]"
                                />
                              </label>
                            </div>

                            <div>
                              <p className="text-[0.625rem] font-medium text-[#6F6561] mb-1.5">
                                Compatible Gift Boxes
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => toggleVariantBoxCompat(product.id, variant.id, 'all')}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[0.6875rem] font-medium border cursor-pointer ${
                                    isAll
                                      ? 'bg-[#231F20] text-white border-[#231F20]'
                                      : 'bg-white text-[#5A514D] border-[#E7DDD5]'
                                  }`}
                                >
                                  {isAll && <Check className="w-3 h-3" />}
                                  All Boxes
                                </button>
                                {catalog.boxes.map((b) => {
                                  const checked = isAll || vs.compatibleBoxIds.includes(b.id);
                                  return (
                                    <button
                                      key={b.id}
                                      type="button"
                                      onClick={() => toggleVariantBoxCompat(product.id, variant.id, b.id)}
                                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[0.6875rem] font-medium border cursor-pointer ${
                                        checked
                                          ? 'bg-[#F7ECEE] text-[#8B2B36] border-[#E5BFC5]'
                                          : 'bg-white text-[#8A7E79] border-[#E7DDD5]'
                                      }`}
                                    >
                                      {checked && <Check className="w-3 h-3" />}
                                      {b.shortDimensions} ({b.colorKey})
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            {filteredProducts.length > 40 && (
              <p className="text-xs text-[#6F6561] text-center">
                Showing first 40 of {filteredProducts.length} products. Use search or category filter to narrow down.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ============ SUB-TAB: CAPACITY REPORTS ============ */}
      {subTab === 'reports' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#6F6561]">
              Live analytics computed from custom gift box orders and packing validation events.
            </p>
            <button
              type="button"
              onClick={loadReport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E7DDD5] text-xs font-medium hover:border-[#B86B77] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingReport ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {report && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white border border-[#E7DDD5] rounded-2xl p-4">
                  <p className="text-xs text-[#6F6561]">Average Products / Box</p>
                  <p className="mt-1 font-display text-3xl font-semibold text-[#231F20] tabular-nums">
                    {report.avgProductsPerBox}
                  </p>
                </div>
                <div className="bg-white border border-[#E7DDD5] rounded-2xl p-4">
                  <p className="text-xs text-[#6F6561]">Validation Blocks Logged</p>
                  <p className="mt-1 font-display text-3xl font-semibold text-[#231F20] tabular-nums">
                    {report.totalFailureEvents}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border border-[#E7DDD5] rounded-2xl p-5 space-y-3">
                  <h3 className="font-display text-base font-semibold text-[#231F20]">Popular Box Sizes</h3>
                  {report.popularBoxes.length === 0 ? (
                    <p className="text-xs text-[#6F6561]">No custom gift box orders yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {report.popularBoxes.map((b) => (
                        <div key={b.boxId} className="flex items-center justify-between text-xs py-1.5 border-b border-[#F2EAE3] last:border-0">
                          <div>
                            <p className="font-medium text-[#231F20]">{b.boxName}</p>
                            <p className="text-[0.6875rem] text-[#6F6561]">{b.dimensions}</p>
                          </div>
                          <span className="font-semibold tabular-nums text-[#231F20]">{b.count} boxes</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-[#E7DDD5] rounded-2xl p-5 space-y-3">
                  <h3 className="font-display text-base font-semibold text-[#231F20]">Common Validation Failures</h3>
                  {report.commonFailures.length === 0 ? (
                    <p className="text-xs text-[#6F6561]">No capacity validation failures recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {report.commonFailures.map((f) => (
                        <div key={f.reason} className="flex items-center justify-between text-xs py-1.5 border-b border-[#F2EAE3] last:border-0">
                          <span className="inline-flex items-center gap-1.5 text-[#8B1A29] font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {f.label}
                          </span>
                          <span className="font-semibold tabular-nums text-[#231F20]">{f.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white border border-[#E7DDD5] rounded-2xl p-5 space-y-3">
                <h3 className="font-display text-base font-semibold text-[#231F20]">Most Added Products</h3>
                {report.topProducts.length === 0 ? (
                  <p className="text-xs text-[#6F6561]">No product packing data yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {report.topProducts.map((p) => (
                      <div key={p.productId} className="flex items-center justify-between text-xs rounded-lg bg-[#FAF6F2] px-3 py-2">
                        <span className="font-medium text-[#231F20] truncate">{p.productName}</span>
                        <span className="tabular-nums font-semibold text-[#6F6561] shrink-0">×{p.quantity}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
});
