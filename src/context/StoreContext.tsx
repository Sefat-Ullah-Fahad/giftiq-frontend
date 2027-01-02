'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api, CATALOG_CHANGED_CHANNEL, withGiftsInsideBox } from '@/lib/api';
import { confirmDialog } from '@/components/ui/ConfirmDialog';
import { useLanguage } from '@/context/LanguageContext';
import { toBnDigits } from '@/lib/i18n';
import { isFirebaseConfigured, subscribeToFirebaseAuth } from '@/lib/firebaseClient';
import {
  calculateBoxCapacity,
  validateAddItem,
  validateFullConfiguration,
  type CapacityErrorCode,
} from '@/lib/capacityEngine';
import { calculateGiftBoxPrice, createEmptyGiftBox } from '@/lib/format';
import { enabledFixedSteps } from '@/lib/builderSteps';
import { trackEcommerce } from '@/lib/analytics';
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
  /** Optional bold first line, e.g. "Signed in". */
  title?: string;
  /** How long the toast stays, in ms. */
  duration: number;
}

export interface ToastOptions {
  title?: string;
  duration?: number;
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
  loginWithGoogle: () => Promise<UserProfile>;
  register: (payload: { name: string; email: string; password: string }) => Promise<UserProfile>;
  sendPasswordReset: (email: string) => Promise<void>;
  /** Asks the customer to confirm first; resolves true when they were signed out. */
  logout: () => Promise<boolean>;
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
  ) => boolean;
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
  /** Lowers (or removes, with delta <= -quantity) one item inside a custom gift box in the bag. */
  changeBoxItemInCart: (
    entryId: string,
    bucket: 'selectedProducts' | 'packagingExtras',
    productId: string,
    variantId: string,
    delta: number
  ) => void;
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
  notify: (message: string, tone?: ToastItem['tone'], options?: ToastOptions) => void;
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
      return opts?.step && opts.step > 1 ? `/builder?step=${Math.min(50, Math.max(1, opts.step))}` : '/builder';
    case 'shop':
      return opts?.category && opts.category !== 'all'
        ? `/products?category=${encodeURIComponent(opts.category)}`
        : '/products';
    case 'product':
      return opts?.productSlug ? `/product/${encodeURIComponent(opts.productSlug)}` : '/products';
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
  if (pathname.startsWith('/products') || pathname.startsWith('/shop')) return 'shop';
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

export function StoreProvider({
  children,
  initialCatalog = null,
}: {
  children: React.ReactNode;
  initialCatalog?: CatalogSnapshot | null;
}) {
  const { tr, num, lang } = useLanguage();
  // Effects that load data read the current language from here, so switching language does not re-run them
  const trRef = useRef(tr);
  useEffect(() => {
    trRef.current = tr;
  }, [tr]);
  const router = useRouter();
  const pathname = usePathname() || '/';

  // Starts from the catalog the server already fetched (if any); the browser still refreshes it on mount.
  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(() =>
    initialCatalog ? withGiftsInsideBox(initialCatalog) : null
  );
  const [loading, setLoading] = useState(!initialCatalog);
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

  // Builder steps the admin turned off: drop their choices from the box being built,
  // so the price and the order never include something the customer cannot see.
  useEffect(() => {
    if (!catalog) return;
    const on = enabledFixedSteps(catalog);
    setBuilderConfig((prev) => {
      const clearWrap = !on.wrap && prev.wrappingPaperId;
      const clearRibbon = !on.ribbon && (prev.ribbonTypeId || prev.ribbonColorId || prev.bowStyleId);
      const clearCard = !on.card && (prev.messageCard.designId || prev.messageCard.message);
      if (!clearWrap && !clearRibbon && !clearCard) return prev;
      return {
        ...prev,
        ...(clearWrap ? { wrappingPaperId: null } : {}),
        ...(clearRibbon ? { ribbonTypeId: null, ribbonColorId: null, bowStyleId: null } : {}),
        ...(clearCard ? { messageCard: createEmptyGiftBox().messageCard } : {}),
      };
    });
  }, [catalog]);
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

  const notify = useCallback(
    (message: string, tone: ToastItem['tone'] = 'default', options?: ToastOptions) => {
      const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      // Errors stay longer so there is time to read what to do next
      const duration = options?.duration ?? (tone === 'error' ? 6000 : 4000);
      setToasts((prev) => [
        ...prev.filter((t) => t.message !== message).slice(-2),
        { id, message, tone, title: options?.title, duration },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // The last catalog as JSON: a refresh that brings nothing new does not re-render the site.
  const catalogJsonRef = useRef<string>('');
  // The catalog the server sent counts as already loaded: an identical refresh then changes nothing.
  const initialCatalogRef = useRef(initialCatalog);
  const refreshCatalog = useCallback(async () => {
    try {
      const data = await api.getCatalog();
      const json = JSON.stringify(data);
      if (json !== catalogJsonRef.current) {
        catalogJsonRef.current = json;
        setCatalog(data);
      }
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'We couldn’t load the shop. Please check your internet connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Load the catalog and the signed-in user from the backend on mount
  useEffect(() => {
    if (!catalogJsonRef.current && initialCatalogRef.current) {
      catalogJsonRef.current = JSON.stringify(withGiftsInsideBox(initialCatalogRef.current));
    }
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

  // Live shop: admin changes (products, prices, stock, boxes, delivery charges…) show up
  // without a page reload. Checked every few seconds while the tab is open, again when the
  // visitor comes back to the tab, and at once in other tabs of this browser after an admin save.
  // The server answers "nothing changed" with a tiny 304, so this costs almost nothing.
  const onAdminPage = pathname.startsWith('/admin');
  useEffect(() => {
    if (onAdminPage) return undefined; // the admin screen reloads its data after each save itself
    const CATALOG_POLL_MS = 20_000;
    const refreshIfVisible = () => {
      if (!document.hidden) void refreshCatalog();
    };
    const id = window.setInterval(refreshIfVisible, CATALOG_POLL_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);
    window.addEventListener('focus', refreshIfVisible);
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CATALOG_CHANGED_CHANNEL);
      channel.onmessage = () => void refreshCatalog();
    }
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', refreshIfVisible);
      window.removeEventListener('focus', refreshIfVisible);
      channel?.close();
    };
  }, [onAdminPage, refreshCatalog]);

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
        setBuilderStep(Math.min(50, Math.max(1, opts.step)));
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

  const loginWithGoogle = useCallback(async () => {
    const res = await api.loginWithGoogle();
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload: { name: string; email: string; password: string }) => {
    const res = await api.register(payload);
    setUser(res.user);
    return res.user;
  }, []);

  const sendPasswordReset = useCallback(
    (email: string) => api.sendPasswordReset(email, lang),
    [lang]
  );

  const logout = useCallback(async () => {
    const ok = await confirmDialog({
      variant: 'danger',
      title: tr('Sign out?', 'সাইন আউট করবেন?'),
      message: tr(
        'You will need to sign in again to see your orders, bag and messages.',
        'অর্ডার, ব্যাগ আর মেসেজ দেখতে আবার সাইন ইন করতে হবে।'
      ),
      confirmLabel: tr('Yes, sign out', 'হ্যাঁ, সাইন আউট'),
      cancelLabel: tr('Stay signed in', 'না, থাকব'),
    });
    if (!ok) return false;
    await api.logout().catch(() => undefined);
    setUser(null);
    // Nothing from the previous person stays on a shared device
    setLastOrderNumber(null);
    setAppliedCoupon(null);
    setBuilderConfig(createEmptyGiftBox());
    notify(tr('See you again soon.', 'আবার দেখা হবে।'), 'success', {
      title: tr('Signed out', 'সাইন আউট হয়েছে'),
    });
    return true;
  }, [notify, tr]);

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
        notify(
          tr('Sign in to save your gift box.', 'বক্সটি সেভ করতে সাইন ইন করুন।'),
          'error'
        );
        navigate('account');
        return;
      }
      const next = [config, ...(user.savedBoxes || []).filter((b) => b.id !== config.id)].slice(0, 15);
      await updateSavedBoxes(next);
      notify(
        tr('You can find it in My Account.', 'মাই অ্যাকাউন্টে গিয়ে বক্সটি পাবেন।'),
        'success',
        { title: tr('Gift box saved', 'গিফট বক্স সেভ হয়েছে') }
      );
    },
    [user, notify, navigate, updateSavedBoxes, tr]
  );

  // Builder helpers
  const resetBuilder = useCallback(() => {
    setBuilderConfig(createEmptyGiftBox(`box-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`));
    setBuilderStep(1);
    notify(tr('Started a new gift box.', 'নতুন করে বক্স সাজানো শুরু হলো।'));
  }, [notify, tr]);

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

      const itemName = result.productName ? `"${result.productName}"` : '';
      const boxName = result.boxName ?? box?.name ?? '';
      let bnMessage = 'এই জিনিসটি বক্সে যোগ করা যাচ্ছে না।';
      switch (reason) {
        case 'no-box':
          bnMessage = 'আগে ধাপ ১ থেকে একটি গিফট বক্স বেছে নিন।';
          break;
        case 'box-unavailable':
          bnMessage = `${boxName} বক্সটি এখন পাওয়া যাচ্ছে না। অন্য একটি বক্স বেছে নিন।`;
          break;
        case 'product-unavailable':
          bnMessage = 'এই পণ্যটি এখন পাওয়া যাচ্ছে না।';
          break;
        case 'incompatible-box':
        case 'dimension-exceeded':
          bnMessage = `${itemName || 'এই জিনিসটি'} ${boxName} বক্সে আঁটবে না। একটি বড় বক্স বেছে নিন।`;
          break;
        case 'out-of-stock':
          bnMessage = `${itemName || 'এই জিনিসটি'} আপনার চাওয়া পরিমাণে স্টকে নেই।`;
          break;
        case 'capacity-exceeded':
          bnMessage =
            result.requiredUnits !== undefined && result.availableUnits !== undefined
              ? `বক্সে যথেষ্ট জায়গা নেই। এটির জন্য ${num(result.requiredUnits)} ইউনিট জায়গা লাগবে, খালি আছে ${num(result.availableUnits)} ইউনিট। কিছু সরিয়ে দিন বা বড় বক্স বেছে নিন।`
              : 'বক্সে যথেষ্ট জায়গা নেই। কিছু সরিয়ে দিন বা বড় বক্স বেছে নিন।';
          break;
        case 'weight-exceeded':
          bnMessage = `${boxName} বক্সের ওজনের সীমা পার হয়ে যাবে। পরিমাণ কমান বা বড় বক্স বেছে নিন।`;
          break;
      }
      const message = tr(result.message || 'This item can’t be added to your box.', bnMessage);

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
          message,
          requiredUnits: result.requiredUnits,
          availableUnits: result.availableUnits,
          requiredWeightGrams: result.requiredWeightGrams,
          availableWeightGrams: result.availableWeightGrams,
          productName: result.productName,
          variantLabel: result.variantLabel,
          pendingItem: { bucket, productId, variantId, delta },
        });
      }

      notify(message, 'error');
    },
    [builderConfig, catalog, notify, tr, num]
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
    ): boolean => {
      if (delta > 0 && catalog) {
        const check = validateAddItem(builderConfig, catalog, bucket, productId, variantId, delta);
        if (!check.ok) {
          handleValidationFailure(bucket, productId, variantId, delta, check);
          return false;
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
      return true;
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

      const switchedTitle = tr(`Switched to ${nextBox.name}`, `${nextBox.name} বক্স বেছে নেওয়া হয়েছে`);
      if (nextSummary.incompatibleItems.length > 0) {
        const count = nextSummary.incompatibleItems.length;
        notify(
          tr(
            `${count} item${count === 1 ? ' doesn’t' : 's don’t'} fit this box. Remove ${
              count === 1 ? 'it' : 'them'
            } or pick a bigger box.`,
            `${num(count)}টি জিনিস এই বক্সে আঁটছে না। সেগুলো সরিয়ে দিন বা বড় বক্স বেছে নিন।`
          ),
          'error',
          { title: switchedTitle }
        );
      } else if (nextSummary.usedCapacityUnits > nextSummary.maxCapacityUnits) {
        notify(
          tr(
            `Your items need more space than this box has (${nextSummary.usedCapacityUnits}/${nextSummary.maxCapacityUnits} units). Remove a few items.`,
            `আপনার জিনিসগুলোর জন্য এই বক্সে জায়গা কম (${num(nextSummary.usedCapacityUnits)}/${num(nextSummary.maxCapacityUnits)} ইউনিট)। কয়েকটি জিনিস সরিয়ে দিন।`
          ),
          'error',
          { title: switchedTitle }
        );
      } else if (nextSummary.usedWeightGrams > nextSummary.maxWeightGrams) {
        notify(
          tr(
            'Your items are too heavy for this box. Lower some quantities.',
            'আপনার জিনিসগুলো এই বক্সের জন্য বেশি ভারী। কিছু জিনিসের পরিমাণ কমান।'
          ),
          'error',
          { title: switchedTitle }
        );
      }
      // When everything still fits, no message: the preview already shows the new box.
    },
    [builderConfig, catalog, notify, tr, num]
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
      notify(
        tr(`Coupon ${res.coupon.code} applied.`, `${res.coupon.code} কুপনটি যোগ হয়েছে।`),
        'success'
      );
    },
    [cartSubtotal, notify, tr]
  );

  const clearCoupon = useCallback(() => setAppliedCoupon(null), []);

  const addCustomBoxToCart = useCallback(
    (config: GiftBoxConfig, customTitle?: string) => {
      if (!catalog) return;
      if (!config.boxId) {
        notify(tr('Pick a gift box first.', 'আগে একটি গিফট বক্স বেছে নিন।'), 'error');
        return;
      }
      const validation = validateFullConfiguration(config, catalog);
      if (!validation.ok) {
        notify(
          tr(
            validation.errors[0] || 'Some items don’t fit in this box.',
            'বক্সে কিছু জিনিস আঁটছে না বা পাওয়া যাচ্ছে না। বক্সের জিনিসগুলো একবার দেখে নিন।'
          ),
          'error'
        );
        return;
      }
      const box = catalog.boxes.find((b) => b.id === config.boxId);
      const breakdown = calculateGiftBoxPrice(config, catalog);
      const title =
        customTitle || (box?.shortDimensions ? `Custom Gift Box (${box.shortDimensions})` : 'Custom Gift Box');
      const entry: CartEntry = {
        id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'custom-box',
        title,
        quantity: 1,
        unitPrice: breakdown.subtotal,
        giftConfig: JSON.parse(JSON.stringify(config)),
      };
      // No success message: the builder opens the bag (or checkout) right after this.
      setCart((prev) => [entry, ...prev]);
      trackEcommerce('add_to_cart', [
        { item_id: `custom-${config.boxId}`, item_name: title, item_category: 'Custom Gift Box', price: entry.unitPrice, quantity: 1 },
      ]);
    },
    [catalog, notify, tr]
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
      trackEcommerce('add_to_cart', [
        { item_id: box.id, item_name: box.name, item_category: 'Ready-Made Box', price: box.price, quantity: 1 },
      ]);
      notify(tr(`${box.name} is in your bag.`, `${box.name} ব্যাগে যোগ হয়েছে।`), 'success', {
        title: tr('Added to bag', 'ব্যাগে যোগ হয়েছে'),
      });
    },
    [notify, tr]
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
      trackEcommerce('add_to_cart', [
        {
          item_id: product.id,
          item_name: product.name,
          item_category: product.category,
          item_variant: variant.label,
          price: variant.price,
          quantity: Math.max(1, Math.min(50, qty)),
        },
      ]);
      notify(tr(`${product.name} is in your bag.`, `${product.name} ব্যাগে যোগ হয়েছে।`), 'success', {
        title: tr('Added to bag', 'ব্যাগে যোগ হয়েছে'),
      });
    },
    [notify, tr]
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

  const changeBoxItemInCart = useCallback(
    (
      entryId: string,
      bucket: 'selectedProducts' | 'packagingExtras',
      productId: string,
      variantId: string,
      delta: number
    ) => {
      if (!catalog || delta >= 0) return; // only taking items out here; adding goes through the builder
      setCart((prev) =>
        prev.map((e) => {
          if (e.id !== entryId || e.type !== 'custom-box' || !e.giftConfig) return e;
          const list = e.giftConfig[bucket]
            .map((i) =>
              i.productId === productId && i.variantId === variantId ? { ...i, quantity: i.quantity + delta } : i
            )
            .filter((i) => i.quantity > 0);
          const giftConfig = { ...e.giftConfig, [bucket]: list };
          return { ...e, giftConfig, unitPrice: calculateGiftBoxPrice(giftConfig, catalog).subtotal };
        })
      );
    },
    [catalog]
  );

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
          const t = trRef.current;
          notify(
            t(
              `${removed} item${removed === 1 ? ' was' : 's were'} removed from your bag because ${
                removed === 1 ? 'it is' : 'they are'
              } no longer available.`,
              `${toBnDigits(removed)}টি জিনিস এখন আর পাওয়া যাচ্ছে না, তাই ব্যাগ থেকে সরিয়ে দেওয়া হয়েছে।`
            ),
            'error'
          );
        }
      } catch {
        if (cancelled) return;
        // Saving stays off so the saved cart is not overwritten with an incomplete one
        notify(
          trRef.current(
            'We couldn’t load your saved bag. Please refresh the page.',
            'আপনার সেভ করা ব্যাগ লোড করা যায়নি। পেজটি রিফ্রেশ করুন।'
          ),
          'error'
        );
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
            notify(
              trRef.current(
                'Some items in your bag are no longer available, so we removed them.',
                'ব্যাগের কিছু জিনিস এখন আর পাওয়া যাচ্ছে না, তাই সেগুলো সরিয়ে দেওয়া হয়েছে।'
              ),
              'error'
            );
          }
        })
        .catch(() => {
          notify(
            trRef.current(
              'We couldn’t save your bag. Please check your internet connection.',
              'আপনার ব্যাগ সেভ করা যায়নি। ইন্টারনেট সংযোগ একবার দেখে নিন।'
            ),
            'error'
          );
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
        notify(
          tr('Sign in to save items to your wishlist.', 'উইশলিস্টে রাখতে সাইন ইন করুন।'),
          'error'
        );
        router.push('/account');
        return;
      }
      const wasSaved = wishlistIds.includes(productId);
      // Optimistic update, rolled back if the request fails
      setWishlistIds((prev) => (wasSaved ? prev.filter((id) => id !== productId) : [productId, ...prev]));
      try {
        if (wasSaved) await api.removeFromWishlist(productId);
        else await api.addToWishlist(productId);
        notify(
          wasSaved
            ? tr('Removed from your wishlist.', 'উইশলিস্ট থেকে সরানো হয়েছে।')
            : tr('Saved to your wishlist.', 'উইশলিস্টে রাখা হয়েছে।'),
          'success'
        );
      } catch (err) {
        setWishlistIds((prev) =>
          wasSaved ? [productId, ...prev.filter((id) => id !== productId)] : prev.filter((id) => id !== productId)
        );
        notify(
          tr(
            err instanceof Error && err.message ? err.message : 'We couldn’t update your wishlist. Please try again.',
            'উইশলিস্ট আপডেট করা যায়নি। আবার চেষ্টা করুন।'
          ),
          'error'
        );
      }
    },
    [userId, wishlistIds, notify, router, tr]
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
      loginWithGoogle,
      register,
      sendPasswordReset,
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
      changeBoxItemInCart,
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
      loginWithGoogle,
      register,
      sendPasswordReset,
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
      changeBoxItemInCart,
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
