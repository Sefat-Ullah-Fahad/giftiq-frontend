'use client';

import { getApiBaseUrl, isRemoteApiConfigured, phoneToSyntheticEmail } from '@/lib/backendConfig';
import {
  firebaseRegisterWithEmail,
  firebaseSignInWithEmail,
  firebaseSignInWithGoogle,
  firebaseSignOut,
  getFirebaseIdToken,
  isFirebaseConfigured,
} from '@/lib/firebaseClient';
import { localDb } from '@/lib/localDb';
import type { CapacityReport, CapacityValidationFailureLog } from '@/lib/capacityEngine';
import type {
  BowStyle,
  CardDesign,
  CartEntry,
  CatalogSnapshot,
  ContactMessage,
  Coupon,
  DeliveryInfo,
  DeliverySettings,
  GiftBoxConfig,
  GiftBoxItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  ReadyMadeBox,
  RibbonColor,
  RibbonType,
  SavedAddress,
  SiteSettings,
  UserProfile,
  WrappingPaper,
} from '@/types';

let memoryPreviewToken: string | null = null;

export function getStoredToken(): string | null {
  if (isRemoteApiConfigured || isFirebaseConfigured || typeof window === 'undefined') return null;
  return memoryPreviewToken;
}

export function setStoredToken(token: string | null) {
  if (isRemoteApiConfigured || isFirebaseConfigured || typeof window === 'undefined') return;
  memoryPreviewToken = token;
}

async function run<T>(fn: () => T): Promise<T> {
  return Promise.resolve().then(fn);
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    auth?: boolean;
  } = {}
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.auth) {
    const token = await getFirebaseIdToken();
    if (!token) {
      throw new Error('Please sign in to continue.');
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : null) || `Request failed (${res.status}).`;
    throw new Error(msg);
  }
  return data as T;
}

export type UploadFolder =
  | 'avatars'
  | 'cards'
  | 'products'
  | 'boxes'
  | 'papers'
  | 'ribbons'
  | 'bows'
  | 'categories'
  | 'ready-made'
  | 'general';

export interface UploadedImage {
  url: string;
  publicId: string;
  width: number;
  height: number;
  bytes: number;
}

export interface TrackedOrder {
  orderNumber: string;
  status: OrderStatus;
  courier?: string | null;
  trackingNumber?: string | null;
  grandTotal: number;
  createdAt: string;
  history: Array<{ status: string; note?: string; at: string }>;
}

export interface ProductReview {
  id: string;
  rating: number;
  title: string;
  comment: string;
  authorName: string;
  authorAvatar?: string;
  createdAt: string;
}

export interface ProductReviewSummary {
  average: number;
  count: number;
  distribution: Record<string, number>;
  reviews: ProductReview[];
}

const EMPTY_REVIEWS: ProductReviewSummary = {
  average: 0,
  count: 0,
  distribution: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 },
  reviews: [],
};

// Demo mode (no backend): the wishlist lives in this browser only
const DEMO_WISHLIST_KEY = 'giftiq_demo_wishlist';
function readDemoWishlist(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(DEMO_WISHLIST_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function writeDemoWishlist(ids: string[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DEMO_WISHLIST_KEY, JSON.stringify(ids));
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const UPLOAD_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

// Sends a multipart/form-data request (image uploads) with the Firebase ID token.
async function multipartRequest<T>(path: string, form: FormData): Promise<T> {
  const token = await getFirebaseIdToken();
  if (!token) {
    throw new Error('Please sign in to continue.');
  }
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    body: form,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : null) || `Upload failed (${res.status}).`;
    throw new Error(msg);
  }
  return data as T;
}

function assertUploadableImage(file: Blob) {
  if (!UPLOAD_IMAGE_TYPES.has(file.type)) {
    throw new Error('Please choose a JPG, PNG or WebP image.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image is too large (max 5 MB).');
  }
}

// Uploads a compressed data-URL avatar to the backend (Cloudinary) and saves it on the user.
// The backend only stores image URLs, so data: URLs must go through POST /api/auth/avatar.
async function uploadAvatarDataUrl(dataUrl: string): Promise<{ user: UserProfile }> {
  const blob = await (await fetch(dataUrl)).blob();
  assertUploadableImage(blob);
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
  const form = new FormData();
  form.append('file', blob, `avatar.${ext}`);
  return multipartRequest<{ user: UserProfile }>('/api/auth/avatar', form);
}

const useLiveBackend = () => isRemoteApiConfigured;
const useLiveAuth = () => isFirebaseConfigured && isRemoteApiConfigured;

export const api = {
  isRemoteMode: useLiveBackend,
  isFirebaseAuthMode: useLiveAuth,

  // Image upload (Cloudinary via backend). Only available when the backend is connected.
  canUploadImages: () => isRemoteApiConfigured && isFirebaseConfigured,
  uploadImage: async (file: File, folder: UploadFolder): Promise<UploadedImage> => {
    if (!(isRemoteApiConfigured && isFirebaseConfigured)) {
      throw new Error('Image upload needs the backend and Firebase login to be configured.');
    }
    assertUploadableImage(file);
    const form = new FormData();
    form.append('folder', folder);
    form.append('file', file, file.name || 'image');
    return multipartRequest<UploadedImage>('/api/uploads', form);
  },

  reloadFromStorage: () => {
    if (!useLiveBackend()) localDb.reloadFromStorage();
  },

  getCatalog: (): Promise<CatalogSnapshot> =>
    useLiveBackend()
      ? apiRequest<CatalogSnapshot>('/api/catalog')
      : run(() => localDb.getCatalog()),

  validateCoupon: (code: string, subtotal: number): Promise<{ coupon: Coupon; discount: number }> =>
    useLiveBackend()
      ? apiRequest<{ coupon: Coupon; discount: number }>('/api/coupons/validate', {
          method: 'POST',
          body: { code, subtotal },
        })
      : run(() => localDb.validateCoupon(code, subtotal)),

  // Smart Gift Box Capacity & Packing (instant client calculation backed by live catalog)
  validateGiftBuilder: (config: GiftBoxConfig) => run(() => localDb.validateGiftBuilder(config)),
  calculateGiftBuilder: (config: GiftBoxConfig) => run(() => localDb.calculateGiftBuilder(config)),
  getCompatibleProducts: (boxId: string) => run(() => localDb.getCompatibleProducts(boxId)),
  addProductToBuilder: (
    config: GiftBoxConfig,
    bucket: 'selectedProducts' | 'packagingExtras',
    productId: string,
    variantId: string,
    delta = 1
  ) => run(() => localDb.addProductToBuilder(config, bucket, productId, variantId, delta)),
  updateBuilderQuantity: (
    config: GiftBoxConfig,
    bucket: 'selectedProducts' | 'packagingExtras',
    productId: string,
    variantId: string,
    qty: number
  ) => run(() => localDb.updateBuilderQuantity(config, bucket, productId, variantId, qty)),
  removeProductFromBuilder: (
    config: GiftBoxConfig,
    bucket: 'selectedProducts' | 'packagingExtras',
    productId: string,
    variantId: string
  ) => run(() => localDb.removeProductFromBuilder(config, bucket, productId, variantId)),
  upgradeBuilderBox: (config: GiftBoxConfig, nextBoxId: string) =>
    run(() => localDb.upgradeBuilderBox(config, nextBoxId)),

  recordCapacityFailure: (
    entry: Omit<CapacityValidationFailureLog, 'id' | 'timestamp'>
  ): Promise<{ ok: boolean }> =>
    useLiveBackend()
      ? apiRequest<{ ok: boolean }>('/api/capacity-failures', {
          method: 'POST',
          body: entry,
        })
      : run(() => localDb.recordCapacityFailure(entry)),

  createOrder: (payload: {
    items: CartEntry[];
    delivery: DeliveryInfo;
    paymentMethod: PaymentMethod;
    couponCode?: string | null;
  }): Promise<Order> =>
    useLiveBackend()
      ? apiRequest<Order>('/api/orders', {
          method: 'POST',
          body: payload,
          auth: true,
        })
      : run(() => localDb.createOrder(payload)),

  // Customer cancels their own order (backend allows only while it is still Pending; stock is returned)
  cancelOrder: (orderId: string, reason?: string): Promise<Order> => {
    if (!useLiveBackend()) {
      return Promise.reject(
        new Error('Order cancellation is available once the site is connected to the backend.')
      );
    }
    return apiRequest<Order>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST',
      body: { reason: reason?.trim() || '' },
      auth: true,
    });
  },

  // Wishlist: returns the product ids the signed-in user saved
  getWishlistIds: async (): Promise<string[]> => {
    if (!useLiveBackend()) return readDemoWishlist();
    const products = await apiRequest<Product[]>('/api/wishlist', { auth: true });
    return products.map((p) => p.id);
  },

  addToWishlist: async (productId: string): Promise<void> => {
    if (!useLiveBackend()) {
      const ids = readDemoWishlist();
      if (!ids.includes(productId)) writeDemoWishlist([productId, ...ids]);
      return;
    }
    await apiRequest<{ ok: boolean }>(`/api/wishlist/${encodeURIComponent(productId)}`, {
      method: 'PUT',
      auth: true,
    });
  },

  removeFromWishlist: async (productId: string): Promise<void> => {
    if (!useLiveBackend()) {
      writeDemoWishlist(readDemoWishlist().filter((id) => id !== productId));
      return;
    }
    await apiRequest<{ ok: boolean }>(`/api/wishlist/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
      auth: true,
    });
  },

  // Product reviews (public list; posting requires a Delivered order containing the product)
  getProductReviews: (productId: string): Promise<ProductReviewSummary> =>
    useLiveBackend()
      ? apiRequest<ProductReviewSummary>(`/api/products/${encodeURIComponent(productId)}/reviews`)
      : Promise.resolve(EMPTY_REVIEWS),

  submitReview: (
    productId: string,
    payload: { rating: number; title?: string; comment?: string }
  ): Promise<{ id: string; rating: number; title: string; comment: string }> => {
    if (!useLiveBackend()) {
      return Promise.reject(
        new Error('Reviews are available once the site is connected to the backend.')
      );
    }
    return apiRequest(`/api/products/${encodeURIComponent(productId)}/reviews`, {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  // Guest order tracking (order number + sender/recipient phone). Backend only.
  trackOrder: (orderNumber: string, phone: string): Promise<TrackedOrder> => {
    if (!useLiveBackend()) {
      return Promise.reject(
        new Error('Order tracking is available once the site is connected to the backend.')
      );
    }
    return apiRequest<TrackedOrder>('/api/orders/track', {
      method: 'POST',
      body: { orderNumber: orderNumber.trim(), phone: phone.trim() },
    });
  },

  submitContact: (payload: {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  }): Promise<{ ok: boolean; message: string }> =>
    useLiveBackend()
      ? apiRequest<{ ok: boolean; message: string }>('/api/contact', {
          method: 'POST',
          body: payload,
        })
      : run(() => localDb.submitContact(payload)),

  // Auth
  me: async (): Promise<{ user: UserProfile | null }> => {
    if (!useLiveAuth()) return run(() => localDb.me());
    const token = await getFirebaseIdToken();
    if (!token) return { user: null };
    return apiRequest<{ user: UserProfile }>('/api/auth/me', { auth: true });
  },

  login: async (email: string, password: string): Promise<{ user: UserProfile; token: string }> => {
    if (!useLiveAuth()) return run(() => localDb.login(email, password));
    const clean = email.trim();
    const isPhone = !clean.includes('@') && clean.replace(/\D/g, '').length >= 10;
    const targetEmail = isPhone ? phoneToSyntheticEmail(clean) : clean;
    const fbUser = await firebaseSignInWithEmail(targetEmail, password);
    const token = await fbUser.getIdToken();
    const synced = await apiRequest<{ user: UserProfile }>('/api/auth/sync', {
      method: 'POST',
      body: { authProvider: isPhone ? 'phone' : 'email' },
      auth: true,
    });
    return { user: synced.user, token };
  },

  loginWithPhone: async (
    phone: string,
    passwordOrOtp: string
  ): Promise<{ user: UserProfile; token: string }> => {
    if (!useLiveAuth()) return run(() => localDb.loginWithPhone(phone, passwordOrOtp));
    const fbUser = await firebaseSignInWithEmail(phoneToSyntheticEmail(phone), passwordOrOtp);
    const token = await fbUser.getIdToken();
    const synced = await apiRequest<{ user: UserProfile }>('/api/auth/sync', {
      method: 'POST',
      body: { phone, authProvider: 'phone' },
      auth: true,
    });
    return { user: synced.user, token };
  },

  registerWithPhone: async (payload: {
    name: string;
    phone: string;
    password: string;
    email?: string;
  }): Promise<{ user: UserProfile; token: string }> => {
    if (!useLiveAuth()) return run(() => localDb.registerWithPhone(payload));
    const targetEmail = payload.email?.trim() || phoneToSyntheticEmail(payload.phone);
    const fbUser = await firebaseRegisterWithEmail(targetEmail, payload.password, payload.name);
    const token = await fbUser.getIdToken(true);
    const synced = await apiRequest<{ user: UserProfile }>('/api/auth/sync', {
      method: 'POST',
      body: { name: payload.name, phone: payload.phone, authProvider: 'phone' },
      auth: true,
    });
    return { user: synced.user, token };
  },

  loginWithGoogle: async (payload: {
    name: string;
    email: string;
    avatarUrl?: string;
  }): Promise<{ user: UserProfile; token: string }> => {
    if (!useLiveAuth()) return run(() => localDb.loginWithGoogle(payload));
    const fbUser = await firebaseSignInWithGoogle();
    const token = await fbUser.getIdToken(true);
    const synced = await apiRequest<{ user: UserProfile }>('/api/auth/sync', {
      method: 'POST',
      body: {
        name: fbUser.displayName || payload.name || undefined,
        avatarUrl: fbUser.photoURL || payload.avatarUrl || undefined,
        authProvider: 'google',
      },
      auth: true,
    });
    return { user: synced.user, token };
  },

  register: async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<{ user: UserProfile; token: string }> => {
    if (!useLiveAuth()) return run(() => localDb.register(payload));
    const fbUser = await firebaseRegisterWithEmail(payload.email, payload.password, payload.name);
    const token = await fbUser.getIdToken(true);
    const synced = await apiRequest<{ user: UserProfile }>('/api/auth/sync', {
      method: 'POST',
      body: { name: payload.name, phone: payload.phone, authProvider: 'email' },
      auth: true,
    });
    return { user: synced.user, token };
  },

  logout: async (): Promise<{ ok: boolean }> => {
    if (useLiveAuth()) {
      await firebaseSignOut();
      return { ok: true };
    }
    return run(() => localDb.logout());
  },

  myOrders: (): Promise<Order[]> =>
    useLiveBackend()
      ? apiRequest<Order[]>('/api/orders/mine', { auth: true })
      : run(() => localDb.myOrders()),

  saveBoxes: (savedBoxes: GiftBoxConfig[]): Promise<{ user: UserProfile }> =>
    useLiveBackend()
      ? apiRequest<{ user: UserProfile }>('/api/auth/saved-boxes', {
          method: 'PUT',
          body: { savedBoxes },
          auth: true,
        })
      : run(() => localDb.saveBoxes(savedBoxes)),

  updateProfile: (payload: {
    name?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string | null;
    defaultAddress?: SavedAddress | null;
  }): Promise<{ user: UserProfile }> => {
    if (!useLiveBackend()) return run(() => localDb.updateProfile(payload));
    const { avatarUrl, ...rest } = payload;
    if (typeof avatarUrl === 'string' && avatarUrl.startsWith('data:')) {
      return (async () => {
        const uploaded = await uploadAvatarDataUrl(avatarUrl);
        if (Object.keys(rest).length === 0) return uploaded;
        return apiRequest<{ user: UserProfile }>('/api/auth/profile', {
          method: 'PUT',
          body: rest,
          auth: true,
        });
      })();
    }
    return apiRequest<{ user: UserProfile }>('/api/auth/profile', {
      method: 'PUT',
      body: payload,
      auth: true,
    });
  },

  // Admin
  adminOverview: () =>
    useLiveBackend()
      ? apiRequest<{
          stats: {
            totalOrders: number;
            totalRevenue: number;
            newOrdersCount: number;
            pendingOrders: number;
            completedOrders: number;
            totalCustomers: number;
            totalAdmins: number;
            totalProducts: number;
            lowStockCount: number;
          };
          lowStockProducts: Product[];
          recentOrders: Order[];
          customers: UserProfile[];
          messages: ContactMessage[];
          coupons: Coupon[];
        }>('/api/admin/overview', { auth: true })
      : run(() => localDb.adminOverview()),

  adminSetUserRole: (userId: string, role: 'customer' | 'admin'): Promise<UserProfile> =>
    useLiveBackend()
      ? apiRequest<UserProfile>(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
          method: 'PATCH',
          body: { role },
          auth: true,
        })
      : run(() => localDb.adminSetUserRole(userId, role)),

  adminOrders: (): Promise<Order[]> =>
    useLiveBackend()
      ? apiRequest<Order[]>('/api/admin/orders', { auth: true })
      : run(() => localDb.adminOrders()),

  adminUpdateOrder: (id: string, status: OrderStatus, notes?: string): Promise<Order> =>
    useLiveBackend()
      ? apiRequest<Order>(`/api/admin/orders/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { status, notes },
          auth: true,
        })
      : run(() => localDb.adminUpdateOrder(id, status, notes)),

  adminCreateBox: (box: Partial<GiftBoxItem>): Promise<GiftBoxItem> =>
    useLiveBackend()
      ? apiRequest<GiftBoxItem>('/api/admin/boxes', { method: 'POST', body: box, auth: true })
      : run(() => localDb.adminCreateBox(box)),

  adminUpdateBox: (id: string, box: Partial<GiftBoxItem>): Promise<GiftBoxItem> =>
    useLiveBackend()
      ? apiRequest<GiftBoxItem>(`/api/admin/boxes/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: box,
          auth: true,
        })
      : run(() => localDb.adminUpdateBox(id, box)),

  adminDeleteBox: (id: string): Promise<{ ok: boolean }> =>
    useLiveBackend()
      ? apiRequest<{ ok: boolean }>(`/api/admin/boxes/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        })
      : run(() => localDb.adminDeleteBox(id)),

  adminCreatePaper: (paper: Partial<WrappingPaper>): Promise<WrappingPaper> =>
    useLiveBackend()
      ? apiRequest<WrappingPaper>('/api/admin/papers', { method: 'POST', body: paper, auth: true })
      : run(() => localDb.adminCreatePaper(paper)),

  adminUpdatePaper: (id: string, paper: Partial<WrappingPaper>): Promise<WrappingPaper> =>
    useLiveBackend()
      ? apiRequest<WrappingPaper>(`/api/admin/papers/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: paper,
          auth: true,
        })
      : run(() => localDb.adminUpdatePaper(id, paper)),

  adminDeletePaper: (id: string): Promise<{ ok: boolean }> =>
    useLiveBackend()
      ? apiRequest<{ ok: boolean }>(`/api/admin/papers/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        })
      : run(() => localDb.adminDeletePaper(id)),

  adminUpdateRibbons: (payload: {
    ribbonTypes?: RibbonType[];
    ribbonColors?: RibbonColor[];
    bowStyles?: BowStyle[];
  }) =>
    useLiveBackend()
      ? apiRequest<{
          ribbonTypes: RibbonType[];
          ribbonColors: RibbonColor[];
          bowStyles: BowStyle[];
        }>('/api/admin/ribbons', { method: 'PUT', body: payload, auth: true })
      : run(() => localDb.adminUpdateRibbons(payload)),

  adminCreateProduct: (product: Partial<Product>): Promise<Product> =>
    useLiveBackend()
      ? apiRequest<Product>('/api/admin/products', { method: 'POST', body: product, auth: true })
      : run(() => localDb.adminCreateProduct(product)),

  adminUpdateProduct: (id: string, product: Partial<Product>): Promise<Product> =>
    useLiveBackend()
      ? apiRequest<Product>(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: product,
          auth: true,
        })
      : run(() => localDb.adminUpdateProduct(id, product)),

  adminDeleteProduct: (id: string): Promise<{ ok: boolean }> =>
    useLiveBackend()
      ? apiRequest<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        })
      : run(() => localDb.adminDeleteProduct(id)),

  adminCreateReadyMade: (box: Partial<ReadyMadeBox>): Promise<ReadyMadeBox> =>
    useLiveBackend()
      ? apiRequest<ReadyMadeBox>('/api/admin/ready-made', { method: 'POST', body: box, auth: true })
      : run(() => localDb.adminCreateReadyMade(box)),

  adminUpdateReadyMade: (id: string, box: Partial<ReadyMadeBox>): Promise<ReadyMadeBox> =>
    useLiveBackend()
      ? apiRequest<ReadyMadeBox>(`/api/admin/ready-made/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: box,
          auth: true,
        })
      : run(() => localDb.adminUpdateReadyMade(id, box)),

  adminDeleteReadyMade: (id: string): Promise<{ ok: boolean }> =>
    useLiveBackend()
      ? apiRequest<{ ok: boolean }>(`/api/admin/ready-made/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        })
      : run(() => localDb.adminDeleteReadyMade(id)),

  adminCreateCardDesign: (card: Partial<CardDesign>): Promise<CardDesign> =>
    useLiveBackend()
      ? apiRequest<CardDesign>('/api/admin/cards', { method: 'POST', body: card, auth: true })
      : run(() => localDb.adminCreateCardDesign(card)),

  adminUpdateCardDesign: (id: string, card: Partial<CardDesign>): Promise<CardDesign> =>
    useLiveBackend()
      ? apiRequest<CardDesign>(`/api/admin/cards/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: card,
          auth: true,
        })
      : run(() => localDb.adminUpdateCardDesign(id, card)),

  adminDeleteCardDesign: (id: string): Promise<{ ok: boolean }> =>
    useLiveBackend()
      ? apiRequest<{ ok: boolean }>(`/api/admin/cards/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        })
      : run(() => localDb.adminDeleteCardDesign(id)),

  adminCreateCategory: (cat: Partial<ProductCategory>): Promise<ProductCategory> =>
    useLiveBackend()
      ? apiRequest<ProductCategory>('/api/admin/categories', { method: 'POST', body: cat, auth: true })
      : run(() => localDb.adminCreateCategory(cat)),

  adminUpdateCategory: (id: string, cat: Partial<ProductCategory>): Promise<ProductCategory> =>
    useLiveBackend()
      ? apiRequest<ProductCategory>(`/api/admin/categories/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: cat,
          auth: true,
        })
      : run(() => localDb.adminUpdateCategory(id, cat)),

  adminDeleteCategory: (id: string): Promise<{ ok: boolean }> =>
    useLiveBackend()
      ? apiRequest<{ ok: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        })
      : run(() => localDb.adminDeleteCategory(id)),

  adminCreateCoupon: (coupon: Partial<Coupon>): Promise<Coupon> =>
    useLiveBackend()
      ? apiRequest<Coupon>('/api/admin/coupons', { method: 'POST', body: coupon, auth: true })
      : run(() => localDb.adminCreateCoupon(coupon)),

  adminUpdateCoupon: (id: string, coupon: Partial<Coupon>): Promise<Coupon> =>
    useLiveBackend()
      ? apiRequest<Coupon>(`/api/admin/coupons/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: coupon,
          auth: true,
        })
      : run(() => localDb.adminUpdateCoupon(id, coupon)),

  adminDeleteCoupon: (id: string): Promise<{ ok: boolean }> =>
    useLiveBackend()
      ? apiRequest<{ ok: boolean }>(`/api/admin/coupons/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        })
      : run(() => localDb.adminDeleteCoupon(id)),

  adminUpdateDelivery: (delivery: Partial<DeliverySettings>): Promise<DeliverySettings> =>
    useLiveBackend()
      ? apiRequest<DeliverySettings>('/api/admin/delivery', { method: 'PUT', body: delivery, auth: true })
      : run(() => localDb.adminUpdateDelivery(delivery)),

  adminUpdateSettings: (settings: Partial<SiteSettings>): Promise<SiteSettings> =>
    useLiveBackend()
      ? apiRequest<SiteSettings>('/api/admin/settings', { method: 'PUT', body: settings, auth: true })
      : run(() => localDb.adminUpdateSettings(settings)),

  adminResolveMessage: (id: string, resolved: boolean): Promise<ContactMessage> =>
    useLiveBackend()
      ? apiRequest<ContactMessage>(`/api/admin/messages/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { resolved },
          auth: true,
        })
      : run(() => localDb.adminResolveMessage(id, resolved)),

  adminCapacityReport: (): Promise<CapacityReport> =>
    useLiveBackend()
      ? apiRequest<CapacityReport>('/api/admin/capacity-report', { auth: true })
      : run(() => localDb.adminCapacityReport()),
};
