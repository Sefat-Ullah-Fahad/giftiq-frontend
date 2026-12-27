'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api, setStoredToken } from '@/lib/api';
import { subscribeToFirebaseAuth } from '@/lib/firebaseClient';
import {
  calculateBoxCapacity,
  validateAddItem,
  validateFullConfiguration,
  type CapacityErrorCode,
} from '@/lib/capacityEngine';
import { calculateGiftBoxPrice, createEmptyGiftBox } from '@/lib/format';
import type {
  CartEntry,
  CatalogSnapshot,
  Coupon,
  GiftBoxConfig,
  PageRoute,
  Product,
  ReadyMadeBox,
  SavedAddress,
  SelectedProductItem,
  UserProfile,
} from '@/types';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'default' | 'success' | 'error';
}

export interface BoxFullAlert {
  boxId: string;
  boxName: string;
  maxItems: number;
  currentCount: number;
  reason: CapacityErrorCode;
  message: string;
  requiredUnits?: number;
  availableUnits?: number;
  requiredWeightGrams?: number;
  availableWeightGrams?: number;
  productName?: string;
  variantLabel?: string;
  pendingItem?: {
    bucket: 'selectedProducts' | 'packagingExtras';
    productId: string;
    variantId: string;
    delta: number;
  };
}

interface StoreContextValue {
  catalog: CatalogSnapshot | null;
  loading: boolean;
  error: string | null;
  refreshCatalog: () => Promise<void>;

  // Navigation (Next.js App Router backed)
  route: PageRoute;
  selectedCategory: string;
  selectedProductSlug: string | null;
  builderStep: number;
  setBuilderStep: (step: number) => void;
  navigate: (route: PageRoute, opts?: { category?: string; productSlug?: string; step?: number }) => void;

  // Auth
  user: UserProfile | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  loginWithPhone: (phone: string, passwordOrOtp: string) => Promise<UserProfile>;
  registerWithPhone: (payload: { name: string; phone: string; password: string; email?: string }) => Promise<UserProfile>;
  loginWithGoogle: (payload: { name: string; email: string; avatarUrl?: string }) => Promise<UserProfile>;
  register: (payload: { name: string; email: string; phone: string; password: string }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  updateProfile: (payload: {
    name?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string | null;
    defaultAddress?: SavedAddress | null;
  }) => Promise<UserProfile>;
  saveBoxToAccount: (config: GiftBoxConfig) => Promise<void>;
  updateSavedBoxes: (savedBoxes: GiftBoxConfig[]) => Promise<void>;

  // Builder State (persisted to localStorage)
  builderConfig: GiftBoxConfig;
  setBuilderConfig: React.Dispatch<React.SetStateAction<GiftBoxConfig>>;
  resetBuilder: () => void;
  loadConfigIntoBuilder: (config: GiftBoxConfig, step?: number) => void;
  toggleBoxItem: (
    bucket: 'selectedProducts' | 'packagingExtras',
    productId: string,
    variantId: string,
    delta: number
  ) => void;
  boxFullAlert: BoxFullAlert | null;
  dismissBoxFullAlert: () => void;
  setBoxItemQty: (
    bucket: 'selectedProducts' | 'packagingExtras',
    productId: string,
    variantId: string,
    qty: number
  ) => void;
  switchBoxWithReport: (nextBoxId: string) => void;

  // Cart & Coupon
  cart: CartEntry[];
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  applyCoupon: (code: string) => Promise<void>;
  clearCoupon: () => void;
  addCustomBoxToCart: (config: GiftBoxConfig, customTitle?: string) => void;
  addReadyMadeToCart: (box: ReadyMadeBox) => void;
  addProductToCart: (product: Product, variantId: string, qty?: number) => void;
  updateCartQty: (entryId: string, delta: number) => void;
  removeCartEntry: (entryId: string) => void;
  clearCart: () => void;

  // Wishlist (product ids of the signed-in user)
  wishlistIds: string[];
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;

  // Last placed order
  lastOrderNumber: string | null;
  setLastOrderNumber: (num: string | null) => void;

  // Toasts
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'kb_cart_v1';
const BUILDER_STORAGE_KEY = 'kb_builder_v2';

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeGiftBoxConfig(raw: unknown): GiftBoxConfig {
  const empty = createEmptyGiftBox(`box-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Partial<GiftBoxConfig>;
  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : empty.id,
    boxId: typeof obj.boxId === 'string' ? obj.boxId : null,
    wrappingPaperId: typeof obj.wrappingPaperId === 'string' ? obj.wrappingPaperId : null,
    ribbonTypeId: typeof obj.ribbonTypeId === 'string' ? obj.ribbonTypeId : null,
    ribbonColorId: typeof obj.ribbonColorId === 'string' ? obj.ribbonColorId : null,
    bowStyleId: typeof obj.bowStyleId === 'string' ? obj.bowStyleId : null,
    selectedProducts: Array.isArray(obj.selectedProducts)
      ? obj.selectedProducts.filter(
          (i): i is SelectedProductItem =>
            Boolean(i && typeof i.productId === 'string' && typeof i.variantId === 'string' && Number(i.quantity) > 0)
        )
      : [],
    packagingExtras: Array.isArray(obj.packagingExtras)
      ? obj.packagingExtras.filter(
          (i): i is SelectedProductItem =>
            Boolean(i && typeof i.productId === 'string' && typeof i.variantId === 'string' && Number(i.quantity) > 0)
        )
      : [],
    messageCard: {
      designId: typeof obj.messageCard?.designId === 'string' ? obj.messageCard.designId : null,
      message: typeof obj.messageCard?.message === 'string' ? obj.messageCard.message : '',
      toName: typeof obj.messageCard?.toName === 'string' ? obj.messageCard.toName : '',
      fromName: typeof obj.messageCard?.fromName === 'string' ? obj.messageCard.fromName : '',
      fontFamily:
        obj.messageCard?.fontFamily === 'sans' || obj.messageCard?.fontFamily === 'script'
          ? obj.messageCard.fontFamily
          : 'serif',
      fontSize:
        obj.messageCard?.fontSize === 'sm' || obj.messageCard?.fontSize === 'lg'
          ? obj.messageCard.fontSize
          : 'md',
      fontColor: typeof obj.messageCard?.fontColor === 'string' ? obj.messageCard.fontColor : '#231F20',
      alignment:
        obj.messageCard?.alignment === 'left' || obj.messageCard?.alignment === 'right'
          ? obj.messageCard.alignment
          : 'center',
    },
  };
}

export function routeToHref(
  route: PageRoute,
  opts?: { category?: string; productSlug?: string; step?: number }
): string {
  switch (route) {
    case 'home':
      return '/';
    case 'builder':
      return opts?.step && opts.step > 1 ? `/builder?step=${Math.min(8, Math.max(1, opts.step))}` : '/builder';
    case 'shop':
      return opts?.category && opts.category !== 'all'
        ? `/shop?category=${encodeURIComponent(opts.category)}`
        : '/shop';
    case 'categories':
      return '/categories';
    case 'product':
      return opts?.productSlug ? `/product/${encodeURIComponent(opts.productSlug)}` : '/shop';
    case 'ready-made':
      return '/ready-made';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'faq':
      return '/faq';
    case 'cart':
      return '/cart';
    case 'checkout':
      return '/checkout';
    case 'account':
      return '/account';
    case 'admin':
      return '/admin';
    default:
      return '/';
  }
}

function pathnameToRoute(pathname: string): PageRoute {
  if (!pathname || pathname === '/') return 'home';
  if (pathname.startsWith('/builder')) return 'builder';
  if (pathname.startsWith('/shop')) return 'shop';
  if (pathname.startsWith('/categories')) return 'categories';
  if (pathname.startsWith('/product/')) return 'product';
  if (pathname.startsWith('/ready-made')) return 'ready-made';
  if (pathname.startsWith('/about')) return 'about';
  if (pathname.startsWith('/contact')) return 'contact';
  if (pathname.startsWith('/faq')) return 'faq';
  if (pathname.startsWith('/cart')) return 'cart';
  if (pathname.startsWith('/checkout')) return 'checkout';
  if (pathname.startsWith('/account')) return 'account';
  if (pathname.startsWith('/admin')) return 'admin';
  return 'home';
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || '/';

  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(null);
  const [builderStep, setBuilderStep] = useState<number>(1);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [builderConfig, setBuilderConfig] = useState<GiftBoxConfig>(() => createEmptyGiftBox());
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [lastOrderNumber, setLastOrderNumber] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [boxFullAlert, setBoxFullAlert] = useState<BoxFullAlert | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

  const route = useMemo(() => pathnameToRoute(pathname), [pathname]);

  useEffect(() => {
    if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(pathname.slice('/product/'.length).split('/')[0] || '');
      if (slug) setSelectedProductSlug(slug);
    }
  }, [pathname]);

  const dismissBoxFullAlert = useCallback(() => setBoxFullAlert(null), []);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'default') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const data = await api.getCatalog();
      setCatalog(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Hydrate catalog, auth, cart & builder draft on client mount only (zero SSR mismatch)
  useEffect(() => {
    try {
      window.localStorage.removeItem('kb_builder_v1');
    } catch {
      // ignore
    }
    setBuilderConfig(normalizeGiftBoxConfig(readStorage<unknown>(BUILDER_STORAGE_KEY, null)));
    const storedCart = readStorage<unknown>(CART_STORAGE_KEY, []);
    setCart(Array.isArray(storedCart) ? (storedCart as CartEntry[]) : []);
    setHydrated(true);

    refreshCatalog();

    if (api.isFirebaseAuthMode()) {
      const unsubscribe = subscribeToFirebaseAuth((fbUser) => {
        if (!fbUser) {
          setUser(null);
          setAuthReady(true);
          return;
        }
        api
          .me()
          .then((res) => setUser(res.user))
          .catch(() => setUser(null))
          .finally(() => setAuthReady(true));
      });
      return () => unsubscribe();
    }

    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));

    if (!api.isRemoteMode()) {
      const handleStorage = (e: StorageEvent) => {
        if (e.key === 'kb_local_db_v2' || e.key === 'kb_auth_user_id_v2') {
          api.reloadFromStorage();
          refreshCatalog();
          api.me().then((res) => setUser(res.user)).catch(() => setUser(null));
        }
      };
      window.addEventListener('storage', handleStorage);
      return () => window.removeEventListener('storage', handleStorage);
    }
    return undefined;
  }, [refreshCatalog]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(BUILDER_STORAGE_KEY, JSON.stringify(builderConfig));
    } catch {
      // ignore
    }
  }, [builderConfig, hydrated]);

  const navigate = useCallback(
    (next: PageRoute, opts?: { category?: string; productSlug?: string; step?: number }) => {
      if (opts?.category !== undefined) {
        setSelectedCategory(opts.category);
      } else if (next === 'shop') {
        setSelectedCategory('all');
      }
      if (opts?.productSlug) {
        setSelectedProductSlug(opts.productSlug);
      }
      if (opts?.step) {
        setBuilderStep(Math.min(8, Math.max(1, opts.step)));
      }
      const href = routeToHref(next, opts);
      router.push(href);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [router]
  );

  // Auth helpers
  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const loginWithPhone = useCallback(async (phone: string, passwordOrOtp: string) => {
    const res = await api.loginWithPhone(phone, passwordOrOtp);
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const registerWithPhone = useCallback(
    async (payload: { name: string; phone: string; password: string; email?: string }) => {
      const res = await api.registerWithPhone(payload);
      setStoredToken(res.token);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const loginWithGoogle = useCallback(
    async (payload: { name: string; email: string; avatarUrl?: string }) => {
      const res = await api.loginWithGoogle(payload);
      setStoredToken(res.token);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const register = useCallback(async (payload: { name: string; email: string; phone: string; password: string }) => {
    const res = await api.register(payload);
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    await api.logout().catch(() => undefined);
    setStoredToken(null);
    setUser(null);
    notify('You have been signed out.');
  }, [notify]);

  const updateProfile = useCallback(
    async (payload: {
      name?: string;
      email?: string;
      phone?: string;
      avatarUrl?: string | null;
      defaultAddress?: SavedAddress | null;
    }) => {
      const res = await api.updateProfile(payload);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const updateSavedBoxes = useCallback(async (savedBoxes: GiftBoxConfig[]) => {
    const res = await api.saveBoxes(savedBoxes);
    setUser(res.user);
  }, []);

  const saveBoxToAccount = useCallback(
    async (config: GiftBoxConfig) => {
      if (!user) {
        notify('Please sign in to save custom gift boxes.', 'error');
        navigate('account');
        return;
      }
      const next = [config, ...(user.savedBoxes || []).filter((b) => b.id !== config.id)].slice(0, 15);
      await updateSavedBoxes(next);
      notify('Custom gift box saved to your account.', 'success');
    },
    [user, notify, navigate, updateSavedBoxes]
  );

  // Builder helpers
  const resetBuilder = useCallback(() => {
    setBuilderConfig(createEmptyGiftBox(`box-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`));
    setBuilderStep(1);
    notify('Started a fresh custom gift box.');
  }, [notify]);

  const loadConfigIntoBuilder = useCallback(
    (config: GiftBoxConfig, step = 1) => {
      setBuilderConfig({
        ...config,
        id: `box-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      });
      navigate('builder', { step });
    },
    [navigate]
  );

  const handleValidationFailure = useCallback(
    (
      bucket: 'selectedProducts' | 'packagingExtras',
      productId: string,
      variantId: string,
      delta: number,
      result: ReturnType<typeof validateAddItem>
    ) => {
      if (!catalog) return;
      const box = catalog.boxes.find((b) => b.id === builderConfig.boxId);
      const summary = calculateBoxCapacity(builderConfig, catalog);
      const reason = result.errorCode || 'capacity-exceeded';

      // Record failure for Admin Capacity Reports
      api
        .recordCapacityFailure({
          boxId: result.boxId ?? builderConfig.boxId,
          boxName: result.boxName ?? box?.name ?? 'No box selected',
          productId,
          productName: result.productName ?? productId,
          variantLabel: result.variantLabel ?? variantId,
          reason,
          message: result.message || 'Item could not fit in the selected box.',
        })
        .catch(() => undefined);

      if (
        reason === 'capacity-exceeded' ||
        reason === 'weight-exceeded' ||
        reason === 'incompatible-box' ||
        reason === 'dimension-exceeded'
      ) {
        setBoxFullAlert({
          boxId: box?.id || builderConfig.boxId || '',
          boxName: box?.name || 'Selected Box',
          maxItems: summary.maxCapacityUnits,
          currentCount: summary.usedCapacityUnits,
          reason,
          message: result.message || 'This item cannot fit in your selected gift box.',
          requiredUnits: result.requiredUnits,
          availableUnits: result.availableUnits,
          requiredWeightGrams: result.requiredWeightGrams,
          availableWeightGrams: result.availableWeightGrams,
          productName: result.productName,
          variantLabel: result.variantLabel,
          pendingItem: { bucket, productId, variantId, delta },
        });
      }

      notify(result.message || 'Cannot add this item to the selected box.', 'error');
    },
    [builderConfig, catalog, notify]
  );

  const setBoxItemQty = useCallback(
    (
      bucket: 'selectedProducts' | 'packagingExtras',
      productId: string,
      variantId: string,
      qty: number
    ) => {
      const clampedQty = Math.max(0, Math.min(25, Math.round(qty)));
      const current =
        builderConfig[bucket].find((i) => i.productId === productId && i.variantId === variantId)?.quantity ?? 0;
      const delta = clampedQty - current;

      if (delta > 0 && catalog) {
        const check = validateAddItem(builderConfig, catalog, bucket, productId, variantId, delta);
        if (!check.ok) {
          handleValidationFailure(bucket, productId, variantId, delta, check);
          return;
        }
      }

      setBuilderConfig((prev) => {
        const list = [...prev[bucket]];
        const idx = list.findIndex((i) => i.productId === productId && i.variantId === variantId);
        if (clampedQty <= 0) {
          if (idx !== -1) list.splice(idx, 1);
        } else if (idx !== -1) {
          list[idx] = { ...list[idx], quantity: clampedQty };
        } else {
          list.push({ productId, variantId, quantity: clampedQty });
        }
        return { ...prev, [bucket]: list };
      });
    },
    [builderConfig, catalog, handleValidationFailure]
  );

  const toggleBoxItem = useCallback(
    (
      bucket: 'selectedProducts' | 'packagingExtras',
      productId: string,
      variantId: string,
      delta: number
    ) => {
      if (delta > 0 && catalog) {
        const check = validateAddItem(builderConfig, catalog, bucket, productId, variantId, delta);
        if (!check.ok) {
          handleValidationFailure(bucket, productId, variantId, delta, check);
          return;
        }
      }
      setBuilderConfig((prev) => {
        const list: SelectedProductItem[] = [...prev[bucket]];
        const idx = list.findIndex((i) => i.productId === productId && i.variantId === variantId);
        const current = idx !== -1 ? list[idx].quantity : 0;
        const nextQty = current + delta;
        if (nextQty <= 0) {
          if (idx !== -1) list.splice(idx, 1);
        } else if (idx !== -1) {
          list[idx] = { ...list[idx], quantity: Math.min(25, nextQty) };
        } else {
          list.push({ productId, variantId, quantity: Math.min(25, nextQty) });
        }
        return { ...prev, [bucket]: list };
      });
    },
    [builderConfig, catalog, handleValidationFailure]
  );

  const switchBoxWithReport = useCallback(
    (nextBoxId: string) => {
      if (!catalog) return;
      const nextBox = catalog.boxes.find((b) => b.id === nextBoxId);
      if (!nextBox) return;

      const nextConfig: GiftBoxConfig = { ...builderConfig, boxId: nextBoxId };
      const nextSummary = calculateBoxCapacity(nextConfig, catalog);
      // Preserve every selection, wrapping paper, ribbon, bow, and message card
      setBuilderConfig(nextConfig);

      if (nextSummary.incompatibleItems.length > 0) {
        notify(
          `Switched to ${nextBox.name}. ${nextSummary.incompatibleItems.length} item${
            nextSummary.incompatibleItems.length === 1 ? ' needs' : 's need'
          } review for this box size.`,
          'error'
        );
      } else if (nextSummary.usedCapacityUnits > nextSummary.maxCapacityUnits) {
        notify(
          `Switched to ${nextBox.name}. Your items exceed its capacity (${nextSummary.usedCapacityUnits}/${nextSummary.maxCapacityUnits} units) — please remove some items.`,
          'error'
        );
      } else if (nextSummary.usedWeightGrams > nextSummary.maxWeightGrams) {
        notify(
          `Switched to ${nextBox.name}. Your items exceed its weight limit — please reduce quantities.`,
          'error'
        );
      } else {
        notify(`Switched to ${nextBox.name}. All your selections are preserved.`, 'success');
      }
    },
    [builderConfig, catalog, notify]
  );

  // Cart calculations
  const cartCount = useMemo(() => cart.reduce((s, e) => s + e.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((s, e) => s + e.unitPrice * e.quantity, 0), [cart]);

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal < appliedCoupon.minSubtotal) return 0;
    return appliedCoupon.type === 'percent'
      ? Math.round((cartSubtotal * appliedCoupon.value) / 100)
      : Math.min(cartSubtotal, appliedCoupon.value);
  }, [appliedCoupon, cartSubtotal]);

  const applyCoupon = useCallback(
    async (code: string) => {
      const res = await api.validateCoupon(code, cartSubtotal);
      setAppliedCoupon(res.coupon);
      notify(`Coupon ${res.coupon.code} applied.`, 'success');
    },
    [cartSubtotal, notify]
  );

  const clearCoupon = useCallback(() => setAppliedCoupon(null), []);

  const addCustomBoxToCart = useCallback(
    (config: GiftBoxConfig, customTitle?: string) => {
      if (!catalog) return;
      if (!config.boxId) {
        notify('Please select a gift box size first.', 'error');
        return;
      }
      const validation = validateFullConfiguration(config, catalog);
      if (!validation.ok) {
        notify(validation.errors[0] || 'Your gift box exceeds capacity or has incompatible items.', 'error');
        return;
      }
      const box = catalog.boxes.find((b) => b.id === config.boxId);
      const breakdown = calculateGiftBoxPrice(config, catalog);
      const title = customTitle || `Custom Gift Box (${box?.shortDimensions || 'Signature'})`;
      const entry: CartEntry = {
        id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'custom-box',
        title,
        quantity: 1,
        unitPrice: breakdown.subtotal,
        giftConfig: JSON.parse(JSON.stringify(config)),
      };
      setCart((prev) => [entry, ...prev]);
      notify('Custom gift box added to your bag.', 'success');
    },
    [catalog, notify]
  );

  const addReadyMadeToCart = useCallback(
    (box: ReadyMadeBox) => {
      setCart((prev) => {
        const existing = prev.find((e) => e.type === 'ready-made' && e.readyMadeId === box.id);
        if (existing) {
          return prev.map((e) => (e.id === existing.id ? { ...e, quantity: e.quantity + 1 } : e));
        }
        return [
          {
            id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: 'ready-made',
            title: box.name,
            quantity: 1,
            unitPrice: box.price,
            readyMadeId: box.id,
          },
          ...prev,
        ];
      });
      notify(`${box.name} added to bag.`, 'success');
    },
    [notify]
  );

  const addProductToCart = useCallback(
    (product: Product, variantId: string, qty = 1) => {
      const variant = product.variants.find((v) => v.id === variantId) || product.variants[0];
      if (!variant) return;
      setCart((prev) => {
        const existing = prev.find(
          (e) => e.type === 'single-product' && e.productId === product.id && e.variantId === variant.id
        );
        if (existing) {
          return prev.map((e) => (e.id === existing.id ? { ...e, quantity: e.quantity + qty } : e));
        }
        return [
          {
            id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: 'single-product',
            title: `${product.name} — ${variant.label}`,
            quantity: qty,
            unitPrice: variant.price,
            productId: product.id,
            variantId: variant.id,
          },
          ...prev,
        ];
      });
      notify(`${product.name} added to bag.`, 'success');
    },
    [notify]
  );

  const updateCartQty = useCallback((entryId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((e) => (e.id === entryId ? { ...e, quantity: e.quantity + delta } : e))
        .filter((e) => e.quantity > 0)
    );
  }, []);

  const removeCartEntry = useCallback((entryId: string) => {
    setCart((prev) => prev.filter((e) => e.id !== entryId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  // Load the wishlist whenever the signed-in user changes
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId) {
      setWishlistIds([]);
      return;
    }
    let cancelled = false;
    api
      .getWishlistIds()
      .then((ids) => {
        if (!cancelled) setWishlistIds(ids);
      })
      .catch(() => {
        if (!cancelled) setWishlistIds([]);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const isInWishlist = useCallback((productId: string) => wishlistIds.includes(productId), [wishlistIds]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!userId) {
        notify('Please sign in to save items to your wishlist.', 'error');
        router.push('/account');
        return;
      }
      const wasSaved = wishlistIds.includes(productId);
      // Optimistic update, rolled back if the request fails
      setWishlistIds((prev) => (wasSaved ? prev.filter((id) => id !== productId) : [productId, ...prev]));
      try {
        if (wasSaved) await api.removeFromWishlist(productId);
        else await api.addToWishlist(productId);
        notify(wasSaved ? 'Removed from your wishlist.' : 'Saved to your wishlist.', 'success');
      } catch (err) {
        setWishlistIds((prev) =>
          wasSaved ? [productId, ...prev.filter((id) => id !== productId)] : prev.filter((id) => id !== productId)
        );
        notify(err instanceof Error ? err.message : 'Could not update your wishlist.', 'error');
      }
    },
    [userId, wishlistIds, notify, router]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      catalog,
      loading,
      error,
      refreshCatalog,
      route,
      selectedCategory,
      selectedProductSlug,
      builderStep,
      setBuilderStep,
      navigate,
      user,
      authReady,
      login,
      loginWithPhone,
      registerWithPhone,
      loginWithGoogle,
      register,
      logout,
      updateProfile,
      saveBoxToAccount,
      updateSavedBoxes,
      builderConfig,
      setBuilderConfig,
      resetBuilder,
      loadConfigIntoBuilder,
      toggleBoxItem,
      boxFullAlert,
      dismissBoxFullAlert,
      setBoxItemQty,
      switchBoxWithReport,
      cart,
      cartCount,
      cartSubtotal,
      appliedCoupon,
      couponDiscount,
      applyCoupon,
      clearCoupon,
      addCustomBoxToCart,
      addReadyMadeToCart,
      addProductToCart,
      updateCartQty,
      removeCartEntry,
      clearCart,
      wishlistIds,
      isInWishlist,
      toggleWishlist,
      lastOrderNumber,
      setLastOrderNumber,
      toasts,
      notify,
      dismissToast,
    }),
    [
      catalog,
      loading,
      error,
      refreshCatalog,
      route,
      selectedCategory,
      selectedProductSlug,
      builderStep,
      navigate,
      user,
      authReady,
      login,
      loginWithPhone,
      registerWithPhone,
      loginWithGoogle,
      register,
      logout,
      updateProfile,
      saveBoxToAccount,
      updateSavedBoxes,
      builderConfig,
      resetBuilder,
      loadConfigIntoBuilder,
      toggleBoxItem,
      boxFullAlert,
      dismissBoxFullAlert,
      setBoxItemQty,
      switchBoxWithReport,
      cart,
      cartCount,
      cartSubtotal,
      appliedCoupon,
      couponDiscount,
      applyCoupon,
      clearCoupon,
      addCustomBoxToCart,
      addReadyMadeToCart,
      addProductToCart,
      updateCartQty,
      removeCartEntry,
      clearCart,
      wishlistIds,
      isInWishlist,
      toggleWishlist,
      lastOrderNumber,
      toasts,
      notify,
      dismissToast,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
