'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { isFirebaseConfigured, subscribeToFirebaseAuth } from '@/lib/firebaseClient';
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
  loginWithPhone: (phone: string, password: string) => Promise<UserProfile>;
  registerWithPhone: (payload: { name: string; phone: string; password: string; email?: string }) => Promise<UserProfile>;
  loginWithGoogle: () => Promise<UserProfile>;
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

  // Builder State (kept in memory only)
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

/** Adds guest cart lines to a saved cart; the same product or ready-made box adds up its quantity. */
function mergeCartEntries(saved: CartEntry[], guest: CartEntry[]): CartEntry[] {
  const merged = [...saved];
  for (const item of guest) {
    const idx = merged.findIndex(
      (e) =>
        e.type === item.type &&
        ((item.type === 'ready-made' && e.readyMadeId === item.readyMadeId) ||
          (item.type === 'single-product' && e.productId === item.productId && e.variantId === item.variantId))
    );
    if (idx !== -1) {
      merged[idx] = { ...merged[idx], quantity: Math.min(50, merged[idx].quantity + item.quantity) };
    } else if (!merged.some((e) => e.id === item.id)) {
      merged.unshift(item);
    }
  }
  return merged.slice(0, 50);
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

  // Load the catalog and the signed-in user from the backend on mount
  useEffect(() => {
    refreshCatalog();

    if (!isFirebaseConfigured) {
      setUser(null);
      setAuthReady(true);
      return undefined;
    }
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
  }, [refreshCatalog]);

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
    setUser(res.user);
    return res.user;
  }, []);

  const loginWithPhone = useCallback(async (phone: string, password: string) => {
    const res = await api.loginWithPhone(phone, password);
    setUser(res.user);
    return res.user;
  }, []);

  const registerWithPhone = useCallback(
    async (payload: { name: string; phone: string; password: string; email?: string }) => {
      const res = await api.registerWithPhone(payload);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const loginWithGoogle = useCallback(async () => {
    const res = await api.loginWithGoogle();
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload: { name: string; email: string; phone: string; password: string }) => {
    const res = await api.register(payload);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    await api.logout().catch(() => undefined);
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
          return prev.map((e) => (e.id === existing.id ? { ...e, quantity: Math.min(50, e.quantity + 1) } : e));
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
          return prev.map((e) => (e.id === existing.id ? { ...e, quantity: Math.min(50, e.quantity + qty) } : e));
        }
        return [
          {
            id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: 'single-product',
            title: `${product.name} — ${variant.label}`,
            quantity: Math.max(1, Math.min(50, qty)),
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
        .map((e) => (e.id === entryId ? { ...e, quantity: Math.min(50, e.quantity + delta) } : e))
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

  // ---- Cart saved in the database (signed-in users) ----
  // A guest's cart lives in memory only; when they sign in it is merged into their saved cart.
  const userId = user?.id ?? null;
  const cartRef = useRef<CartEntry[]>(cart);
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);
  const cartLoadedFor = useRef<string | null>(null); // user whose saved cart is loaded
  const lastSavedCart = useRef<string>('[]');
  const prevUserId = useRef<string | null>(null);

  useEffect(() => {
    const previous = prevUserId.current;
    prevUserId.current = userId;
    cartLoadedFor.current = null;

    if (!userId) {
      // Signed out: the cart stays saved in the database, so clear it from this screen
      if (previous) {
        setCart([]);
        setAppliedCoupon(null);
      }
      return;
    }

    // Items added before signing in (a different account's cart is never carried over)
    const guestItems = previous ? [] : cartRef.current;
    let cancelled = false;

    (async () => {
      try {
        const saved = await api.getCart();
        let result = saved;
        if (guestItems.length > 0) {
          result = await api.saveCart(mergeCartEntries(saved.items, guestItems));
        }
        if (cancelled) return;
        lastSavedCart.current = JSON.stringify(result.items);
        setCart(result.items);
        cartLoadedFor.current = userId;
        const removed = saved.removed + (result === saved ? 0 : result.removed);
        if (removed > 0) {
          notify(
            `${removed} item${removed === 1 ? ' was' : 's were'} removed from your bag because ${
              removed === 1 ? 'it is' : 'they are'
            } no longer available.`,
            'error'
          );
        }
      } catch {
        if (cancelled) return;
        // Saving stays off so the saved cart is not overwritten with an incomplete one
        notify('Could not load your saved bag. Please refresh the page.', 'error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, notify]);

  // Save every change of a signed-in user's cart (debounced)
  useEffect(() => {
    if (!userId || cartLoadedFor.current !== userId) return undefined;
    const sent = JSON.stringify(cart);
    if (sent === lastSavedCart.current) return undefined;

    const timer = window.setTimeout(() => {
      api
        .saveCart(cart)
        .then((res) => {
          if (cartLoadedFor.current !== userId) return;
          const saved = JSON.stringify(res.items);
          lastSavedCart.current = saved;
          // Show the server's prices, unless the cart changed while saving
          if (JSON.stringify(cartRef.current) === sent && saved !== sent) {
            setCart(res.items);
          }
          if (res.removed > 0) {
            notify('Some items in your bag are no longer available and were removed.', 'error');
          }
        })
        .catch(() => {
          notify('Could not save your bag. Please check your connection.', 'error');
        });
    }, 500);

    return () => window.clearTimeout(timer);
  }, [cart, userId, notify]);

  // Load the wishlist whenever the signed-in user changes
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
