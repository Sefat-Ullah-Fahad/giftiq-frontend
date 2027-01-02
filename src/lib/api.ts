'use client';

import { getApiBaseUrl, phoneToSyntheticEmail } from '@/lib/backendConfig';
import { trackBusy } from '@/lib/busy';
import { builderRoleOf } from '@/lib/builderSteps';
import {
  firebaseRegisterWithEmail,
  firebaseSendPasswordReset,
  firebaseSignInWithEmail,
  firebaseSignInWithGoogle,
  firebaseSignOut,
  getFirebaseIdToken,
} from '@/lib/firebaseClient';
import type { CapacityReport, CapacityValidationFailureLog } from '@/lib/capacityEngine';
import type {
  AppNotification,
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

// All data comes from the backend. NEXT_PUBLIC_API_URL must be set in frontend/.env.
function requireApiBaseUrl(): string {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error('Backend is not configured. Set NEXT_PUBLIC_API_URL in frontend/.env and restart the frontend.');
  }
  return baseUrl;
}

/**
 * Gifts always sit inside the box and take up its space. The "internal packaging / filler" switch
 * only decides that for packaging add-ons (categories in the Extras step), so it is ignored elsewhere.
 */
export function withGiftsInsideBox(catalog: CatalogSnapshot): CatalogSnapshot {
  const extras = new Set(catalog.categories.filter((c) => builderRoleOf(c) === 'extras').map((c) => c.slug));
  return {
    ...catalog,
    products: catalog.products.map((p) =>
      extras.has(p.category) || p.isInternalPackaging ? p : { ...p, isInternalPackaging: true }
    ),
  };
}

/** Other tabs of this browser listen here and reload the shop data after an admin save. */
export const CATALOG_CHANGED_CHANNEL = 'giftiq-catalog-changed';

function announceCatalogChange() {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(CATALOG_CHANGED_CHANNEL);
  channel.postMessage(Date.now());
  channel.close();
}

function apiRequest<T>(
  path: string,
  options: Parameters<typeof sendRequest>[1] = {}
): Promise<T> {
  const method = options.method || 'GET';
  if (method === 'GET') return sendRequest<T>(path, options);
  return trackBusy(
    sendRequest<T>(path, options).then((result) => {
      if (path.startsWith('/api/admin')) announceCatalogChange();
      return result;
    })
  );
}

async function sendRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    auth?: boolean;
    /** 'no-cache' lets the browser reuse its copy when the server answers 304 (ETag). */
    cache?: RequestCache;
  } = {}
): Promise<T> {
  const baseUrl = requireApiBaseUrl();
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
    cache: options.cache ?? 'no-store',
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

export type ReadyMadePayload = Omit<Partial<ReadyMadeBox>, 'originalPrice'> & {
  originalPrice?: number | null;
};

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

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const UPLOAD_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

// Sends a multipart/form-data request (image uploads) with the Firebase ID token.
function multipartRequest<T>(path: string, form: FormData): Promise<T> {
  return trackBusy(sendMultipart<T>(path, form));
}

async function sendMultipart<T>(path: string, form: FormData): Promise<T> {
  const token = await getFirebaseIdToken();
  if (!token) {
    throw new Error('Please sign in to continue.');
  }
  const res = await fetch(`${requireApiBaseUrl()}${path}`, {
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
/**
 * Saves the signed-in Firebase user in our database. If that fails, sign out again so the
 * site never sits in a half-signed-in state (signed in to Firebase, unknown to the backend).
 */
async function syncOrSignOut(body: Record<string, unknown>): Promise<{ user: UserProfile }> {
  try {
    return await apiRequest<{ user: UserProfile }>('/api/auth/sync', { method: 'POST', body, auth: true });
  } catch (err) {
    await firebaseSignOut().catch(() => undefined);
    throw err;
  }
}

/** Same as syncOrSignOut for a brand-new account: remove it so the customer can simply try again. */
async function syncOrUndoSignup(
  fbUser: { delete: () => Promise<void> },
  body: Record<string, unknown>
): Promise<{ user: UserProfile }> {
  try {
    return await apiRequest<{ user: UserProfile }>('/api/auth/sync', { method: 'POST', body, auth: true });
  } catch (err) {
    await fbUser.delete().catch(() => firebaseSignOut().catch(() => undefined));
    throw err;
  }
}

// The backend only stores image URLs, so data: URLs must go through POST /api/auth/avatar.
async function uploadAvatarDataUrl(dataUrl: string): Promise<{ user: UserProfile }> {
  const blob = await (await fetch(dataUrl)).blob();
  assertUploadableImage(blob);
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
  const form = new FormData();
  form.append('file', blob, `avatar.${ext}`);
  return multipartRequest<{ user: UserProfile }>('/api/auth/avatar', form);
}

export const api = {
  // Image upload (Cloudinary via backend)
  uploadImage: async (file: File, folder: UploadFolder): Promise<UploadedImage> => {
    assertUploadableImage(file);
    const form = new FormData();
    form.append('folder', folder);
    form.append('file', file, file.name || 'image');
    return multipartRequest<UploadedImage>('/api/uploads', form);
  },

  getCatalog: async (): Promise<CatalogSnapshot> =>
    withGiftsInsideBox(await apiRequest<CatalogSnapshot>('/api/catalog', { cache: 'no-cache' })),

  validateCoupon: (code: string, subtotal: number): Promise<{ coupon: Coupon; discount: number }> =>
    apiRequest<{ coupon: Coupon; discount: number }>('/api/coupons/validate', {
          method: 'POST',
          body: { code, subtotal },
        }),

  recordCapacityFailure: (
    entry: Omit<CapacityValidationFailureLog, 'id' | 'timestamp'>
  ): Promise<{ ok: boolean }> =>
    apiRequest<{ ok: boolean }>('/api/capacity-failures', {
          method: 'POST',
          body: entry,
        }),

  createOrder: (payload: {
    items: CartEntry[];
    delivery: DeliveryInfo;
    paymentMethod: PaymentMethod;
    couponCode?: string | null;
  }): Promise<Order> =>
    apiRequest<Order>('/api/orders', {
          method: 'POST',
          body: payload,
          auth: true,
        }),

  // Customer cancels their own order (backend allows only while it is still Pending; stock is returned)
  cancelOrder: (orderId: string, reason?: string): Promise<Order> =>
    apiRequest<Order>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST',
      body: { reason: reason?.trim() || '' },
      auth: true,
    }),

  // Cart of the signed-in user, saved in the database. The backend re-prices every
  // line and drops items that are no longer sold (`removed` says how many).
  getCart: (): Promise<{ items: CartEntry[]; removed: number }> =>
    apiRequest<{ items: CartEntry[]; removed: number }>('/api/cart', { auth: true }),

  saveCart: (items: CartEntry[]): Promise<{ items: CartEntry[]; removed: number }> =>
    apiRequest<{ items: CartEntry[]; removed: number }>('/api/cart', {
      method: 'PUT',
      body: { items },
      auth: true,
    }),

  // Wishlist: returns the product ids the signed-in user saved
  getWishlistIds: async (): Promise<string[]> => {
    const products = await apiRequest<Product[]>('/api/wishlist', { auth: true });
    return products.map((p) => p.id);
  },

  addToWishlist: async (productId: string): Promise<void> => {
    await apiRequest<{ ok: boolean }>(`/api/wishlist/${encodeURIComponent(productId)}`, {
      method: 'PUT',
      auth: true,
    });
  },

  removeFromWishlist: async (productId: string): Promise<void> => {
    await apiRequest<{ ok: boolean }>(`/api/wishlist/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
      auth: true,
    });
  },

  // Product reviews (public list; posting requires a Delivered order containing the product)
  getProductReviews: (productId: string): Promise<ProductReviewSummary> =>
    apiRequest<ProductReviewSummary>(`/api/products/${encodeURIComponent(productId)}/reviews`),

  submitReview: (
    productId: string,
    payload: { rating: number; title?: string; comment?: string }
  ): Promise<{ id: string; rating: number; title: string; comment: string }> =>
    apiRequest(`/api/products/${encodeURIComponent(productId)}/reviews`, {
      method: 'POST',
      body: payload,
      auth: true,
    }),

  // Guest order tracking (order number + sender/recipient phone)
  trackOrder: (orderNumber: string, phone: string): Promise<TrackedOrder> =>
    apiRequest<TrackedOrder>('/api/orders/track', {
      method: 'POST',
      body: { orderNumber: orderNumber.trim(), phone: phone.trim() },
    }),

  /** Send a support message (signed-in customers only). */
  submitContact: (payload: {
    topic: string;
    subject: string;
    orderNumber?: string;
    phone?: string;
    message: string;
  }): Promise<{ ok: boolean; message: ContactMessage }> =>
    apiRequest<{ ok: boolean; message: ContactMessage }>('/api/contact', {
      method: 'POST',
      body: payload,
      auth: true,
    }),

  /** The signed-in customer's support messages and our replies. */
  myMessages: (): Promise<{ messages: ContactMessage[] }> =>
    apiRequest<{ messages: ContactMessage[] }>('/api/contact/mine', { auth: true }),

  // Auth (Firebase login, then the backend syncs the user into PostgreSQL)
  me: async (): Promise<{ user: UserProfile | null }> => {
    const token = await getFirebaseIdToken();
    if (!token) return { user: null };
    return apiRequest<{ user: UserProfile }>('/api/auth/me', { auth: true });
  },

  login: async (email: string, password: string): Promise<{ user: UserProfile }> => {
    const clean = email.trim();
    // Accounts opened earlier with a mobile number still sign in with that number
    const isPhone = !clean.includes('@') && clean.replace(/\D/g, '').length >= 10;
    const targetEmail = isPhone ? phoneToSyntheticEmail(clean) : clean;
    await firebaseSignInWithEmail(targetEmail, password);
    return syncOrSignOut({ authProvider: isPhone ? 'phone' : 'email' });
  },

  loginWithGoogle: async (): Promise<{ user: UserProfile }> => {
    const fbUser = await firebaseSignInWithGoogle();
    await fbUser.getIdToken(true);
    return syncOrSignOut({
      name: fbUser.displayName || undefined,
      avatarUrl: fbUser.photoURL || undefined,
      authProvider: 'google',
    });
  },

  register: async (payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ user: UserProfile }> => {
    const fbUser = await firebaseRegisterWithEmail(payload.email, payload.password, payload.name);
    await fbUser.getIdToken(true);
    return syncOrUndoSignup(fbUser, { name: payload.name, authProvider: 'email' });
  },

  /** Emails a link to choose a new password. */
  sendPasswordReset: (email: string, languageCode: 'en' | 'bn'): Promise<void> =>
    firebaseSendPasswordReset(email, languageCode),

  logout: async (): Promise<{ ok: boolean }> => {
    await firebaseSignOut();
    return { ok: true };
  },

  myOrders: (): Promise<Order[]> =>
    apiRequest<Order[]>('/api/orders/mine', { auth: true }),

  saveBoxes: (savedBoxes: GiftBoxConfig[]): Promise<{ user: UserProfile }> =>
    apiRequest<{ user: UserProfile }>('/api/auth/saved-boxes', {
          method: 'PUT',
          body: { savedBoxes },
          auth: true,
        }),

  updateProfile: (payload: {
    name?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string | null;
    defaultAddress?: SavedAddress | null;
  }): Promise<{ user: UserProfile }> => {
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

  // Notifications (polled while a tab is open)
  notifications: (after?: string): Promise<{ items: AppNotification[]; unread: number; serverTime: string }> =>
    apiRequest<{ items: AppNotification[]; unread: number; serverTime: string }>(
      after ? `/api/notifications?after=${encodeURIComponent(after)}` : '/api/notifications',
      { auth: true }
    ),

  markNotificationsRead: (ids?: string[]): Promise<{ ok: boolean }> =>
    apiRequest<{ ok: boolean }>('/api/notifications/read', { method: 'POST', body: { ids }, auth: true }),

  // Admin

  adminOverview: () =>
    apiRequest<{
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
        }>('/api/admin/overview', { auth: true }),

  adminSetUserRole: (userId: string, role: 'customer' | 'admin'): Promise<UserProfile> =>
    apiRequest<UserProfile>(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
          method: 'PATCH',
          body: { role },
          auth: true,
        }),

  adminOrders: (): Promise<Order[]> =>
    apiRequest<Order[]>('/api/admin/orders', { auth: true }),

  adminUpdateOrder: (id: string, status: OrderStatus, notes?: string): Promise<Order> =>
    apiRequest<Order>(`/api/admin/orders/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { status, notes },
          auth: true,
        }),

  adminCreateBox: (box: Partial<GiftBoxItem>): Promise<GiftBoxItem> =>
    apiRequest<GiftBoxItem>('/api/admin/boxes', { method: 'POST', body: box, auth: true }),

  adminUpdateBox: (id: string, box: Partial<GiftBoxItem>): Promise<GiftBoxItem> =>
    apiRequest<GiftBoxItem>(`/api/admin/boxes/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: box,
          auth: true,
        }),

  adminDeleteBox: (id: string): Promise<{ ok: boolean }> =>
    apiRequest<{ ok: boolean }>(`/api/admin/boxes/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        }),

  adminCreatePaper: (paper: Partial<WrappingPaper>): Promise<WrappingPaper> =>
    apiRequest<WrappingPaper>('/api/admin/papers', { method: 'POST', body: paper, auth: true }),

  adminUpdatePaper: (id: string, paper: Partial<WrappingPaper>): Promise<WrappingPaper> =>
    apiRequest<WrappingPaper>(`/api/admin/papers/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: paper,
          auth: true,
        }),

  adminDeletePaper: (id: string): Promise<{ ok: boolean }> =>
    apiRequest<{ ok: boolean }>(`/api/admin/papers/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        }),

  adminUpdateRibbons: (payload: {
    ribbonTypes?: RibbonType[];
    ribbonColors?: RibbonColor[];
    bowStyles?: BowStyle[];
  }) =>
    apiRequest<{
          ribbonTypes: RibbonType[];
          ribbonColors: RibbonColor[];
          bowStyles: BowStyle[];
        }>('/api/admin/ribbons', { method: 'PUT', body: payload, auth: true }),

  adminCreateProduct: (product: Partial<Product>): Promise<Product> =>
    apiRequest<Product>('/api/admin/products', { method: 'POST', body: product, auth: true }),

  adminUpdateProduct: (id: string, product: Partial<Product>): Promise<Product> =>
    apiRequest<Product>(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: product,
          auth: true,
        }),

  adminDeleteProduct: (id: string): Promise<{ ok: boolean }> =>
    apiRequest<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        }),

  adminCreateReadyMade: (box: ReadyMadePayload): Promise<ReadyMadeBox> =>
    apiRequest<ReadyMadeBox>('/api/admin/ready-made', { method: 'POST', body: box, auth: true }),

  // originalPrice: null clears a previously set "was" price
  adminUpdateReadyMade: (id: string, box: ReadyMadePayload): Promise<ReadyMadeBox> =>
    apiRequest<ReadyMadeBox>(`/api/admin/ready-made/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: box,
          auth: true,
        }),

  adminDeleteReadyMade: (id: string): Promise<{ ok: boolean }> =>
    apiRequest<{ ok: boolean }>(`/api/admin/ready-made/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        }),

  adminCreateCardDesign: (card: Partial<CardDesign>): Promise<CardDesign> =>
    apiRequest<CardDesign>('/api/admin/cards', { method: 'POST', body: card, auth: true }),

  adminUpdateCardDesign: (id: string, card: Partial<CardDesign>): Promise<CardDesign> =>
    apiRequest<CardDesign>(`/api/admin/cards/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: card,
          auth: true,
        }),

  adminDeleteCardDesign: (id: string): Promise<{ ok: boolean }> =>
    apiRequest<{ ok: boolean }>(`/api/admin/cards/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        }),

  adminCreateCategory: (cat: Partial<ProductCategory>): Promise<ProductCategory> =>
    apiRequest<ProductCategory>('/api/admin/categories', { method: 'POST', body: cat, auth: true }),

  adminUpdateCategory: (id: string, cat: Partial<ProductCategory>): Promise<ProductCategory> =>
    apiRequest<ProductCategory>(`/api/admin/categories/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: cat,
          auth: true,
        }),

  adminDeleteCategory: (id: string): Promise<{ ok: boolean }> =>
    apiRequest<{ ok: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        }),

  adminCreateCoupon: (coupon: Partial<Coupon>): Promise<Coupon> =>
    apiRequest<Coupon>('/api/admin/coupons', { method: 'POST', body: coupon, auth: true }),

  adminUpdateCoupon: (id: string, coupon: Partial<Coupon>): Promise<Coupon> =>
    apiRequest<Coupon>(`/api/admin/coupons/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: coupon,
          auth: true,
        }),

  adminDeleteCoupon: (id: string): Promise<{ ok: boolean }> =>
    apiRequest<{ ok: boolean }>(`/api/admin/coupons/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          auth: true,
        }),

  adminUpdateDelivery: (delivery: Partial<DeliverySettings>): Promise<DeliverySettings> =>
    apiRequest<DeliverySettings>('/api/admin/delivery', { method: 'PUT', body: delivery, auth: true }),

  adminUpdateSettings: (settings: Partial<SiteSettings>): Promise<SiteSettings> =>
    apiRequest<SiteSettings>('/api/admin/settings', { method: 'PUT', body: settings, auth: true }),

  adminResolveMessage: (id: string, resolved: boolean): Promise<ContactMessage> =>
    apiRequest<ContactMessage>(`/api/admin/messages/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { resolved },
          auth: true,
        }),

  /** Reply to a support message; the reply shows on the customer's profile and marks it resolved. */
  adminReplyMessage: (id: string, reply: string): Promise<ContactMessage> =>
    apiRequest<ContactMessage>(`/api/admin/messages/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { reply },
      auth: true,
    }),

  adminCapacityReport: (): Promise<CapacityReport> =>
    apiRequest<CapacityReport>('/api/admin/capacity-report', { auth: true }),
};
