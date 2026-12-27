'use client';

import { createSeedCatalog } from '@/data/seedCatalog';
import {
  calculateBoxCapacity,
  checkVariantBoxCompatibility,
  enrichCatalogWithCapacitySpecs,
  getBoxPhysicalSpecs,
  getUpgradeBoxes,
  getVariantPhysicalSpecs,
  validateAddItem,
  validateFullConfiguration,
  type CapacityErrorCode,
  type CapacityReport,
  type CapacityValidationFailureLog,
} from '@/lib/capacityEngine';
import { calculateGiftBoxPrice, findProductAndVariant, slugify } from '@/lib/format';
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
import { isValidAvatarUrl } from '@/lib/avatar';
import { sanitizeImageUrl } from '@/lib/safeUrl';

export const PRIMARY_ADMIN_EMAIL = 'fahad.exprovia@gmail.com';

interface StoredUser extends UserProfile {
  password: string;
}

interface LocalDatabase {
  version: number;
  catalog: CatalogSnapshot;
  orders: Order[];
  users: StoredUser[];
  messages: ContactMessage[];
  capacityFailureLogs: CapacityValidationFailureLog[];
}

const DB_STORAGE_KEY = 'kb_local_db_v2';
const SESSION_USER_KEY = 'kb_auth_user_id_v2';

function createInitialDb(): LocalDatabase {
  const catalog = enrichCatalogWithCapacitySpecs(createSeedCatalog());
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

  const users: StoredUser[] = [
    {
      id: 'usr-admin',
      name: 'Fahad (Admin)',
      email: PRIMARY_ADMIN_EMAIL,
      phone: '+880 1711-000842',
      role: 'admin',
      authProvider: 'email',
      savedBoxes: [],
      createdAt: daysAgo(90),
      password: 'admin123',
    },
    {
      id: 'usr-demo-1',
      name: 'Nusrat Jahan',
      email: 'nusrat@example.com',
      phone: '01712-345678',
      role: 'customer',
      authProvider: 'email',
      savedBoxes: [],
      createdAt: daysAgo(18),
      password: 'customer123',
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord-1001',
      orderNumber: 'KB-2026-1001',
      confirmedAt: daysAgo(1),
      userId: 'usr-demo-1',
      items: [
        {
          id: 'item-1',
          type: 'ready-made',
          title: 'The Blush Hour Edit',
          quantity: 1,
          unitPrice: 1680,
          readyMadeId: 'rm-rose-delight',
        },
      ],
      delivery: {
        senderName: 'Nusrat Jahan',
        senderPhone: '01712-345678',
        recipientName: 'Farhana Rahman',
        recipientPhone: '01819-223344',
        recipientAddress: 'House 42, Road 7, Dhanmondi',
        division: 'Dhaka',
        district: 'Dhaka',
        areaType: 'city-corporation',
        cityCorporation: 'Dhaka South City Corporation',
        thana: 'Dhanmondi',
        ward: 'Ward 15',
        area: 'Dhanmondi',
        postalCode: '1209',
        deliveryDate: daysAgo(-2).slice(0, 10),
        instructions: 'Please call 15 minutes before arriving.',
        zone: 'inside-dhaka',
      },
      paymentMethod: 'cod',
      subtotal: 1680,
      deliveryCharge: 70,
      discount: 0,
      couponCode: null,
      grandTotal: 1750,
      status: 'Preparing Gift',
      createdAt: daysAgo(1),
      updatedAt: daysAgo(0),
    },
    {
      id: 'ord-1002',
      orderNumber: 'KB-2026-1002',
      confirmedAt: daysAgo(4),
      userId: null,
      items: [
        {
          id: 'item-2',
          type: 'custom-box',
          title: 'Custom Gift Box (10 × 8 × 2)',
          quantity: 1,
          unitPrice: 1940,
          giftConfig: {
            id: 'box-sample-1',
            boxId: 'box-10x8x2-kraft',
            wrappingPaperId: 'wrap-black-gold-bow',
            ribbonTypeId: 'rt-velvet',
            ribbonColorId: 'rc-burgundy',
            bowStyleId: 'bow-luxury',
            selectedProducts: [
              { productId: 'fr-8pc', variantId: 'fr-8pc-v1', quantity: 1 },
              { productId: 'bty-mini-perfume', variantId: 'bty-mini-perfume-v1', quantity: 1 },
              { productId: 'life-candle', variantId: 'life-candle-v2', quantity: 1 },
            ],
            packagingExtras: [
              { productId: 'pkg-wax-seal', variantId: 'pkg-wax-seal-v2', quantity: 1 },
            ],
            messageCard: {
              designId: 'card-anniversary',
              message: 'Every year with you feels quieter, warmer, and brighter. Happy Anniversary.',
              toName: 'Ayesha',
              fromName: 'Tanvir',
              fontFamily: 'serif',
              fontSize: 'md',
              fontColor: '#F9F3EE',
              alignment: 'center',
            },
          },
        },
      ],
      delivery: {
        senderName: 'Tanvir Ahmed',
        senderPhone: '01755-667788',
        recipientName: 'Ayesha Siddika',
        recipientPhone: '01755-112233',
        recipientAddress: 'Flat 4B, Road 19, Gulshan 2',
        division: 'Dhaka',
        district: 'Dhaka',
        areaType: 'city-corporation',
        cityCorporation: 'Dhaka North City Corporation',
        thana: 'Gulshan',
        ward: 'Ward 19',
        area: 'Gulshan',
        postalCode: '1212',
        deliveryDate: daysAgo(2).slice(0, 10),
        instructions: 'Leave at reception if unavailable.',
        zone: 'inside-dhaka',
      },
      paymentMethod: 'cod',
      subtotal: 1940,
      deliveryCharge: 70,
      discount: 150,
      couponCode: 'LOVE150',
      grandTotal: 1860,
      status: 'Delivered',
      createdAt: daysAgo(4),
      updatedAt: daysAgo(2),
    },
  ];

  return {
    version: 3,
    catalog,
    orders,
    users,
    messages: [],
    capacityFailureLogs: [],
  };
}

let memoryDb: LocalDatabase | null = null;

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function sanitizeUser(u: StoredUser): UserProfile {
  const { password: _pw, ...profile } = u;
  return profile;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function loadLocalDb(): LocalDatabase {
  if (!isBrowser()) {
    if (!memoryDb) memoryDb = createInitialDb();
    return memoryDb;
  }
  if (memoryDb) return memoryDb;
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDatabase;
      if (
        parsed &&
        parsed.catalog &&
        Array.isArray(parsed.catalog.boxes) &&
        parsed.catalog.boxes.length > 0 &&
        Array.isArray(parsed.catalog.products) &&
        Array.isArray(parsed.catalog.wrappingPapers) &&
        Array.isArray(parsed.catalog.ribbonTypes) &&
        Array.isArray(parsed.catalog.ribbonColors) &&
        Array.isArray(parsed.catalog.bowStyles) &&
        Array.isArray(parsed.catalog.cardDesigns)
      ) {
        if (parsed.version !== 3) {
          const freshSeed = createSeedCatalog();
          const nonFashion = parsed.catalog.products.filter((p) => p.category !== 'fashion');
          const freshFashion = freshSeed.products.filter((p) => p.category === 'fashion');
          parsed.catalog.products = [...nonFashion, ...freshFashion];
          parsed.catalog.categories = freshSeed.categories;
          parsed.catalog.readyMadeBoxes = freshSeed.readyMadeBoxes;
          parsed.version = 3;
          parsed.catalog = enrichCatalogWithCapacitySpecs(parsed.catalog);
          if (!Array.isArray(parsed.capacityFailureLogs)) {
            parsed.capacityFailureLogs = [];
          }
          persistDb(parsed);
          return memoryDb!;
        }
        let migrated = false;
        if (parsed.catalog.settings) {
          if (parsed.catalog.settings.storeName === 'Kagoz & Bow') {
            parsed.catalog.settings.storeName = 'Giftiq';
            migrated = true;
          }
          if (parsed.catalog.settings.contactEmail === 'care@kagozandbow.com') {
            parsed.catalog.settings.contactEmail = 'care@giftiq.com';
            migrated = true;
          }
        }
        if (Array.isArray(parsed.users)) {
          parsed.users.forEach((u) => {
            if (u.email === 'admin@kagozandbow.com' || u.email === 'admin@giftiq.com') {
              u.email = PRIMARY_ADMIN_EMAIL;
              u.name = u.name === 'Boutique Manager' ? 'Fahad (Admin)' : u.name;
              u.role = 'admin';
              migrated = true;
            }
            if (u.email.toLowerCase() === PRIMARY_ADMIN_EMAIL && u.role !== 'admin') {
              u.role = 'admin';
              migrated = true;
            }
          });
          if (!parsed.users.some((u) => u.email.toLowerCase() === PRIMARY_ADMIN_EMAIL)) {
            parsed.users.unshift({
              id: 'usr-admin-fahad',
              name: 'Fahad (Admin)',
              email: PRIMARY_ADMIN_EMAIL,
              phone: '+880 1711-000842',
              role: 'admin',
              authProvider: 'email',
              savedBoxes: [],
              createdAt: new Date().toISOString(),
              password: 'admin123',
            });
            migrated = true;
          }
        }
        if (Array.isArray(parsed.catalog.coupons)) {
          parsed.catalog.coupons.forEach((c) => {
            if (c.code === 'KAGOZ10') {
              c.code = 'GIFTIQ10';
              migrated = true;
            }
          });
        }
        parsed.catalog.products.forEach((p) => {
          p.variants?.forEach((v) => {
            if (v.label === 'Kagoz & Bow Seal Pack') {
              v.label = 'Giftiq Seal Pack';
              migrated = true;
            }
          });
        });
        if (Array.isArray(parsed.orders)) {
          parsed.orders.forEach((o) => {
            const legacy = o as Order & { trackingId?: string | null };
            if ('trackingId' in legacy) {
              delete legacy.trackingId;
              migrated = true;
            }
          });
        }
        parsed.catalog = enrichCatalogWithCapacitySpecs(parsed.catalog);
        if (!Array.isArray(parsed.capacityFailureLogs)) {
          parsed.capacityFailureLogs = [];
        }
        if (migrated) {
          persistDb(parsed);
          return memoryDb!;
        }
        memoryDb = parsed;
        return memoryDb;
      }
    }
  } catch {
    // ignore storage errors
  }
  memoryDb = createInitialDb();
  persistDb(memoryDb);
  return memoryDb;
}

function persistDb(db: LocalDatabase) {
  memoryDb = db;
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

function getCurrentStoredUser(db: LocalDatabase): StoredUser | null {
  if (!isBrowser()) return null;
  try {
    const uid = window.localStorage.getItem(SESSION_USER_KEY);
    if (!uid) return null;
    return db.users.find((u) => u.id === uid) || null;
  } catch {
    return null;
  }
}

function setSessionUserId(userId: string | null) {
  if (!isBrowser()) return;
  try {
    if (userId) window.localStorage.setItem(SESSION_USER_KEY, userId);
    else window.localStorage.removeItem(SESSION_USER_KEY);
  } catch {
    // ignore
  }
}

function requireAdmin(db: LocalDatabase): StoredUser {
  const u = getCurrentStoredUser(db);
  if (!u || u.role !== 'admin') {
    throw new Error('Administrator sign-in required.');
  }
  return u;
}

export function isValidImageUrl(raw?: string | null): boolean {
  return Boolean(sanitizeImageUrl(raw));
}

function requireImageUrl(raw: string | undefined, label = 'Image URL'): string {
  const value = (raw ?? '').trim();
  if (!value) {
    throw new Error(`${label} is required.`);
  }
  if (!isValidImageUrl(value)) {
    throw new Error(`${label} must start with https://, http://, or /.`);
  }
  return value;
}

function sanitizeImageUrlUpdate(raw: string | undefined, prev: string | undefined): string | undefined {
  if (raw === undefined) return prev;
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Image URL is required.');
  }
  if (!isValidImageUrl(trimmed)) {
    throw new Error('Image URL must start with https://, http://, or /.');
  }
  return trimmed;
}

function computeDiscount(coupon: Coupon | undefined, subtotal: number): number {
  if (!coupon || !coupon.isActive || subtotal <= 0 || subtotal < coupon.minSubtotal) return 0;
  if (coupon.type === 'percent') {
    const pct = Math.min(100, Math.max(0, Number(coupon.value) || 0));
    return Math.min(subtotal, Math.round((subtotal * pct) / 100));
  }
  return Math.min(subtotal, Math.max(0, Number(coupon.value) || 0));
}

function computeItemUnitPrice(item: CartEntry, catalog: CatalogSnapshot): number {
  if (item.type === 'custom-box' && item.giftConfig) {
    return calculateGiftBoxPrice(item.giftConfig, catalog).subtotal;
  }
  if (item.type === 'ready-made' && item.readyMadeId) {
    const rm = catalog.readyMadeBoxes.find((r) => r.id === item.readyMadeId);
    if (rm) return rm.price;
  }
  if (item.type === 'single-product' && item.productId && item.variantId) {
    const { variant } = findProductAndVariant(catalog.products, item.productId, item.variantId);
    if (variant) return variant.price;
  }
  return Math.max(0, Math.round(item.unitPrice || 0));
}

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function normalizePhone(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('880') && digits.length >= 13) return `0${digits.slice(3)}`;
  return digits;
}

const POST_CONFIRMED_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Preparing Gift',
  'Packaging',
  'Shipped',
  'Delivered',
];

const ERROR_CODE_LABELS: Record<CapacityErrorCode, string> = {
  'no-box': 'No Box Selected',
  'box-unavailable': 'Box Unavailable',
  'product-unavailable': 'Product Unavailable',
  'incompatible-box': 'Incompatible Box Size',
  'dimension-exceeded': 'Physical Dimensions Exceeded',
  'out-of-stock': 'Out of Stock',
  'capacity-exceeded': 'Space Capacity Exceeded',
  'weight-exceeded': 'Weight Limit Exceeded',
};

function appendFailureLog(
  db: LocalDatabase,
  entry: Omit<CapacityValidationFailureLog, 'id' | 'timestamp'>
) {
  if (!Array.isArray(db.capacityFailureLogs)) db.capacityFailureLogs = [];
  db.capacityFailureLogs.unshift({
    ...entry,
    id: uid('capfail'),
    timestamp: new Date().toISOString(),
  });
  if (db.capacityFailureLogs.length > 250) {
    db.capacityFailureLogs = db.capacityFailureLogs.slice(0, 250);
  }
}

export const localDb = {
  reloadFromStorage(): void {
    memoryDb = null;
    loadLocalDb();
  },

  getCatalog(): CatalogSnapshot {
    return clone(loadLocalDb().catalog);
  },

  recordCapacityFailure(entry: Omit<CapacityValidationFailureLog, 'id' | 'timestamp'>): { ok: boolean } {
    const db = loadLocalDb();
    appendFailureLog(db, entry);
    persistDb(db);
    return { ok: true };
  },

  validateGiftBuilder(config: GiftBoxConfig) {
    const db = loadLocalDb();
    return validateFullConfiguration(config, db.catalog);
  },

  calculateGiftBuilder(config: GiftBoxConfig) {
    const db = loadLocalDb();
    return {
      capacity: calculateBoxCapacity(config, db.catalog),
      pricing: calculateGiftBoxPrice(config, db.catalog),
      upgrades: getUpgradeBoxes(config, db.catalog),
    };
  },

  getCompatibleProducts(boxId: string): Product[] {
    const db = loadLocalDb();
    const box = db.catalog.boxes.find((b) => b.id === boxId);
    if (!box) return [];
    return clone(
      db.catalog.products.filter(
        (p) => p.isAvailable && p.variants.some((v) => checkVariantBoxCompatibility(p, v, box).compatible)
      )
    );
  },

  addProductToBuilder(
    config: GiftBoxConfig,
    bucket: 'selectedProducts' | 'packagingExtras',
    productId: string,
    variantId: string,
    delta = 1
  ) {
    const db = loadLocalDb();
    const check = validateAddItem(config, db.catalog, bucket, productId, variantId, delta);
    if (!check.ok) {
      appendFailureLog(db, {
        boxId: check.boxId ?? config.boxId,
        boxName: check.boxName ?? 'No box',
        productId,
        productName: check.productName ?? productId,
        variantLabel: check.variantLabel ?? variantId,
        reason: check.errorCode || 'capacity-exceeded',
        message: check.message || 'Item could not be added.',
      });
      persistDb(db);
      return { ok: false, validation: check, config: clone(config), capacity: calculateBoxCapacity(config, db.catalog) };
    }
    const next = clone(config);
    const list = next[bucket];
    const idx = list.findIndex((i) => i.productId === productId && i.variantId === variantId);
    if (idx !== -1) list[idx].quantity = Math.min(25, list[idx].quantity + delta);
    else list.push({ productId, variantId, quantity: Math.min(25, Math.max(1, delta)) });
    return { ok: true, validation: check, config: next, capacity: calculateBoxCapacity(next, db.catalog) };
  },

  updateBuilderQuantity(
    config: GiftBoxConfig,
    bucket: 'selectedProducts' | 'packagingExtras',
    productId: string,
    variantId: string,
    nextQty: number
  ) {
    const db = loadLocalDb();
    const current = config[bucket].find((i) => i.productId === productId && i.variantId === variantId)?.quantity ?? 0;
    const clamped = Math.max(0, Math.min(25, Math.round(nextQty)));
    const delta = clamped - current;
    if (delta > 0) {
      return this.addProductToBuilder(config, bucket, productId, variantId, delta);
    }
    const next = clone(config);
    if (clamped <= 0) {
      next[bucket] = next[bucket].filter((i) => !(i.productId === productId && i.variantId === variantId));
    } else {
      const idx = next[bucket].findIndex((i) => i.productId === productId && i.variantId === variantId);
      if (idx !== -1) next[bucket][idx].quantity = clamped;
    }
    return { ok: true, validation: { ok: true }, config: next, capacity: calculateBoxCapacity(next, db.catalog) };
  },

  removeProductFromBuilder(
    config: GiftBoxConfig,
    bucket: 'selectedProducts' | 'packagingExtras',
    productId: string,
    variantId: string
  ) {
    const db = loadLocalDb();
    const next = clone(config);
    next[bucket] = next[bucket].filter((i) => !(i.productId === productId && i.variantId === variantId));
    return { ok: true, config: next, capacity: calculateBoxCapacity(next, db.catalog) };
  },

  upgradeBuilderBox(config: GiftBoxConfig, nextBoxId: string) {
    const db = loadLocalDb();
    const box = db.catalog.boxes.find((b) => b.id === nextBoxId);
    if (!box) throw new Error('Target gift box not found.');
    const next: GiftBoxConfig = { ...clone(config), boxId: nextBoxId };
    const capacity = calculateBoxCapacity(next, db.catalog);
    return {
      ok: true,
      config: next,
      capacity,
      incompatibleItems: capacity.incompatibleItems,
    };
  },

  validateCoupon(code: string, subtotal: number): { coupon: Coupon; discount: number } {
    const db = loadLocalDb();
    const clean = code.trim().toUpperCase();
    const coupon = db.catalog.coupons.find((c) => c.code.toUpperCase() === clean && c.isActive);
    if (!coupon) throw new Error('Coupon code not found or inactive.');
    if (subtotal < coupon.minSubtotal) {
      throw new Error(`Minimum order subtotal of ৳${coupon.minSubtotal.toLocaleString('en-US')} required.`);
    }
    return { coupon: clone(coupon), discount: computeDiscount(coupon, subtotal) };
  },

  createOrder(payload: {
    items: CartEntry[];
    delivery: DeliveryInfo;
    paymentMethod: PaymentMethod;
    couponCode?: string | null;
  }): Order {
    const db = loadLocalDb();
    const currentUser = getCurrentStoredUser(db);
    if (!currentUser) {
      throw new Error('Please sign in or create an account before placing an order.');
    }
    if (!payload.items || payload.items.length === 0) {
      throw new Error('Your shopping bag is empty.');
    }
    const normalizedItems: CartEntry[] = payload.items.map((item) => ({
      ...clone(item),
      quantity: Math.max(1, Math.min(50, Number(item.quantity) || 1)),
      unitPrice: computeItemUnitPrice(item, db.catalog),
    }));

    // Authoritative capacity & compatibility validation before deducting stock or saving order
    for (const item of normalizedItems) {
      if (item.type === 'custom-box' && item.giftConfig) {
        const validation = validateFullConfiguration(item.giftConfig, db.catalog);
        if (!validation.ok) {
          const reason: CapacityErrorCode =
            validation.summary.incompatibleItems.length > 0
              ? validation.summary.incompatibleItems[0].errorCode || 'incompatible-box'
              : validation.summary.usedCapacityUnits > validation.summary.maxCapacityUnits
              ? 'capacity-exceeded'
              : validation.summary.usedWeightGrams > validation.summary.maxWeightGrams
              ? 'weight-exceeded'
              : 'box-unavailable';
          appendFailureLog(db, {
            boxId: item.giftConfig.boxId,
            boxName: validation.summary.box?.name || 'Unknown box',
            productId: validation.summary.incompatibleItems[0]?.product.id || 'order-validation',
            productName: validation.summary.incompatibleItems[0]?.product.name || item.title,
            variantLabel: validation.summary.incompatibleItems[0]?.variant.label || 'Checkout',
            reason,
            message: validation.errors.join(' '),
          });
          persistDb(db);
          throw new Error(`Order validation failed for "${item.title}": ${validation.errors.join(' ')}`);
        }
      }
    }

    const subtotal = normalizedItems.reduce((sum, e) => sum + e.unitPrice * e.quantity, 0);

    let discount = 0;
    let appliedCode: string | null = null;
    if (payload.couponCode) {
      const coupon = db.catalog.coupons.find(
        (c) => c.code.toUpperCase() === payload.couponCode!.trim().toUpperCase() && c.isActive
      );
      if (coupon && subtotal >= coupon.minSubtotal) {
        discount = computeDiscount(coupon, subtotal);
        appliedCode = coupon.code;
        coupon.usageCount += 1;
      }
    }

    const isFreeDhaka =
      db.catalog.delivery.freeDeliveryThreshold > 0 &&
      subtotal >= db.catalog.delivery.freeDeliveryThreshold &&
      payload.delivery.zone === 'inside-dhaka';

    const deliveryCharge = isFreeDhaka
      ? 0
      : payload.delivery.zone === 'outside-dhaka'
      ? db.catalog.delivery.outsideDhakaCharge
      : db.catalog.delivery.insideDhakaCharge;

    // Deduct stock gracefully for single products & box contents
    const decrementProduct = (productId: string, variantId: string, qty: number) => {
      const prod = db.catalog.products.find((p) => p.id === productId);
      if (!prod) return;
      const variant = prod.variants.find((v) => v.id === variantId);
      if (variant) variant.stock = Math.max(0, variant.stock - qty);
      prod.stock = prod.variants.reduce((s, v) => s + v.stock, 0);
    };

    for (const item of normalizedItems) {
      if (item.type === 'single-product' && item.productId && item.variantId) {
        decrementProduct(item.productId, item.variantId, item.quantity);
      } else if (item.type === 'custom-box' && item.giftConfig) {
        const box = db.catalog.boxes.find((b) => b.id === item.giftConfig!.boxId);
        if (box) box.stock = Math.max(0, box.stock - item.quantity);
        for (const p of item.giftConfig.selectedProducts) {
          decrementProduct(p.productId, p.variantId, p.quantity * item.quantity);
        }
        for (const p of item.giftConfig.packagingExtras) {
          decrementProduct(p.productId, p.variantId, p.quantity * item.quantity);
        }
      }
    }

    const nextSeq = 1001 + db.orders.length;
    const nowIso = new Date().toISOString();

    const order: Order = {
      id: uid('ord'),
      orderNumber: `KB-2026-${nextSeq}`,
      confirmedAt: null,
      userId: currentUser.id,
      items: normalizedItems,
      delivery: clone(payload.delivery),
      paymentMethod: payload.paymentMethod,
      subtotal,
      deliveryCharge,
      discount,
      couponCode: appliedCode,
      grandTotal: Math.max(0, subtotal - discount + deliveryCharge),
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.orders.unshift(order);
    persistDb(db);
    return clone(order);
  },

  submitContact(payload: { name: string; email: string; phone: string; subject: string; message: string }) {
    const db = loadLocalDb();
    if (!payload.name.trim() || !payload.email.trim() || !payload.message.trim()) {
      throw new Error('Please fill in name, email, and message.');
    }
    db.messages.unshift({
      id: uid('msg'),
      name: payload.name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      subject: payload.subject.trim() || 'General Inquiry',
      message: payload.message.trim(),
      createdAt: new Date().toISOString(),
      resolved: false,
    });
    persistDb(db);
    return { ok: true, message: 'Thank you — our Dhaka atelier team will respond shortly.' };
  },

  me(): { user: UserProfile | null } {
    const db = loadLocalDb();
    const u = getCurrentStoredUser(db);
    return { user: u ? clone(sanitizeUser(u)) : null };
  },

  login(identifier: string, password: string): { user: UserProfile; token: string } {
    const db = loadLocalDb();
    const clean = identifier.trim();
    if (!clean) {
      throw new Error('Please enter your email or phone number.');
    }
    if (!password) {
      throw new Error('Please enter a password.');
    }
    const cleanEmail = clean.toLowerCase();
    const cleanPhone = normalizePhone(clean);
    const isPhoneLookup = !clean.includes('@') && cleanPhone.length >= 10;

    let user = db.users.find((u) => {
      if (isPhoneLookup) {
        return normalizePhone(u.phone) === cleanPhone;
      }
      return u.email.toLowerCase() === cleanEmail;
    });

    // Dummy login mode: any email or phone logs in cleanly and saves to DB
    if (!user) {
      const displayName = isPhoneLookup
        ? `User ${cleanPhone.slice(-4)}`
        : cleanEmail
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (ch) => ch.toUpperCase());
      const isInitialAdmin = !isPhoneLookup && cleanEmail === PRIMARY_ADMIN_EMAIL;
      user = {
        id: uid('usr'),
        name: isInitialAdmin ? 'Fahad (Admin)' : displayName,
        email: isPhoneLookup ? `${cleanPhone}@phone.giftiq.local` : cleanEmail,
        phone: isPhoneLookup ? cleanPhone : '',
        authProvider: isPhoneLookup ? 'phone' : 'email',
        role: isInitialAdmin ? 'admin' : 'customer',
        savedBoxes: [],
        createdAt: new Date().toISOString(),
        password,
      };
      db.users.push(user);
      persistDb(db);
    } else if (!isPhoneLookup && cleanEmail === PRIMARY_ADMIN_EMAIL && user.role !== 'admin') {
      user.role = 'admin';
      persistDb(db);
    }
    setSessionUserId(user.id);
    return { user: clone(sanitizeUser(user)), token: `local-${user.id}` };
  },

  loginWithPhone(phone: string, passwordOrOtp: string): { user: UserProfile; token: string } {
    const db = loadLocalDb();
    const cleanPhone = normalizePhone(phone);
    if (cleanPhone.length < 10) {
      throw new Error('Please enter a valid mobile number (e.g. 01XXXXXXXXX).');
    }
    const secret = passwordOrOtp.trim();
    if (!secret) {
      throw new Error('Please enter a password.');
    }
    let user = db.users.find((u) => normalizePhone(u.phone) === cleanPhone);
    if (!user) {
      user = {
        id: uid('usr'),
        name: `User ${cleanPhone.slice(-4)}`,
        email: `${cleanPhone}@phone.giftiq.local`,
        phone: cleanPhone,
        authProvider: 'phone',
        role: 'customer',
        savedBoxes: [],
        createdAt: new Date().toISOString(),
        password: secret,
      };
      db.users.push(user);
      persistDb(db);
    }
    setSessionUserId(user.id);
    return { user: clone(sanitizeUser(user)), token: `local-${user.id}` };
  },

  registerWithPhone(payload: {
    name: string;
    phone: string;
    password: string;
    email?: string;
  }): { user: UserProfile; token: string } {
    const db = loadLocalDb();
    const cleanPhone = normalizePhone(payload.phone);
    const cleanEmail = (payload.email || '').trim().toLowerCase();
    if (!payload.name.trim()) {
      throw new Error('Please enter your full name.');
    }
    if (cleanPhone.length < 10) {
      throw new Error('Please enter a valid mobile number (e.g. 01XXXXXXXXX).');
    }
    if (payload.password.length < 4) {
      throw new Error('Please enter a password (at least 4 characters).');
    }
    if (db.users.some((u) => normalizePhone(u.phone) === cleanPhone)) {
      throw new Error('An account with this phone number already exists.');
    }
    if (cleanEmail && db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const created: StoredUser = {
      id: uid('usr'),
      name: payload.name.trim(),
      email: cleanEmail || `${cleanPhone}@phone.giftiq.local`,
      phone: cleanPhone,
      authProvider: 'phone',
      role: cleanEmail === PRIMARY_ADMIN_EMAIL ? 'admin' : 'customer',
      savedBoxes: [],
      createdAt: new Date().toISOString(),
      password: payload.password,
    };
    db.users.push(created);
    persistDb(db);
    setSessionUserId(created.id);
    return { user: clone(sanitizeUser(created)), token: `local-${created.id}` };
  },

  loginWithGoogle(payload: { name: string; email: string; avatarUrl?: string }): {
    user: UserProfile;
    token: string;
  } {
    const db = loadLocalDb();
    const cleanEmail = payload.email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Please enter a valid Gmail address.');
    }
    const cleanAvatar =
      payload.avatarUrl && isValidAvatarUrl(payload.avatarUrl)
        ? payload.avatarUrl.trim()
        : undefined;
    let user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      const displayName =
        payload.name.trim() ||
        cleanEmail
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (ch) => ch.toUpperCase());
      user = {
        id: uid('usr'),
        name: cleanEmail === PRIMARY_ADMIN_EMAIL ? 'Fahad (Admin)' : displayName,
        email: cleanEmail,
        phone: '',
        avatarUrl: cleanAvatar,
        authProvider: 'google',
        role: cleanEmail === PRIMARY_ADMIN_EMAIL ? 'admin' : 'customer',
        savedBoxes: [],
        createdAt: new Date().toISOString(),
        password: uid('google'),
      };
      db.users.push(user);
      persistDb(db);
    } else {
      let changed = false;
      if (cleanEmail === PRIMARY_ADMIN_EMAIL && user.role !== 'admin') {
        user.role = 'admin';
        changed = true;
      }
      if (!user.avatarUrl && cleanAvatar) {
        user.avatarUrl = cleanAvatar;
        changed = true;
      }
      if (changed) persistDb(db);
    }
    setSessionUserId(user.id);
    return { user: clone(sanitizeUser(user)), token: `local-${user.id}` };
  },

  register(payload: { name: string; email: string; phone: string; password: string }): {
    user: UserProfile;
    token: string;
  } {
    const db = loadLocalDb();
    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanPhone = normalizePhone(payload.phone);
    if (!payload.name.trim() || !cleanEmail || payload.password.length < 6) {
      throw new Error('Please enter a name, valid email, and password (6+ characters).');
    }
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    if (cleanPhone && db.users.some((u) => normalizePhone(u.phone) === cleanPhone)) {
      throw new Error('An account with this phone number already exists.');
    }
    const created: StoredUser = {
      id: uid('usr'),
      name: payload.name.trim(),
      email: cleanEmail,
      phone: cleanPhone || payload.phone.trim(),
      authProvider: 'email',
      role: cleanEmail === PRIMARY_ADMIN_EMAIL ? 'admin' : 'customer',
      savedBoxes: [],
      createdAt: new Date().toISOString(),
      password: payload.password,
    };
    db.users.push(created);
    persistDb(db);
    setSessionUserId(created.id);
    return { user: clone(sanitizeUser(created)), token: `local-${created.id}` };
  },

  logout(): { ok: boolean } {
    setSessionUserId(null);
    return { ok: true };
  },

  myOrders(): Order[] {
    const db = loadLocalDb();
    const u = getCurrentStoredUser(db);
    if (!u) return [];
    const userPhone = normalizePhone(u.phone);
    return clone(
      db.orders.filter(
        (o) =>
          o.userId === u.id ||
          (userPhone.length >= 10 && normalizePhone(o.delivery.senderPhone) === userPhone)
      )
    );
  },

  saveBoxes(savedBoxes: GiftBoxConfig[]): { user: UserProfile } {
    const db = loadLocalDb();
    const u = getCurrentStoredUser(db);
    if (!u) throw new Error('Please sign in first.');
    u.savedBoxes = clone(savedBoxes);
    persistDb(db);
    return { user: clone(sanitizeUser(u)) };
  },

  updateProfile(payload: {
    name?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string | null;
    defaultAddress?: SavedAddress | null;
  }): { user: UserProfile } {
    const db = loadLocalDb();
    const u = getCurrentStoredUser(db);
    if (!u) throw new Error('Please sign in first.');

    if (payload.name !== undefined) {
      const nextName = payload.name.trim();
      if (!nextName) throw new Error('Name cannot be empty.');
      u.name = nextName;
    }

    if (payload.email !== undefined) {
      const currentIsSynthetic = u.email.endsWith('@phone.giftiq.local');
      const nextEmail = payload.email.trim().toLowerCase();
      if (!currentIsSynthetic && nextEmail !== u.email.toLowerCase()) {
        throw new Error('Registered email cannot be changed.');
      }
      if (!nextEmail || !nextEmail.includes('@')) {
        throw new Error('Please enter a valid email address.');
      }
      if (
        nextEmail !== u.email.toLowerCase() &&
        db.users.some((other) => other.id !== u.id && other.email.toLowerCase() === nextEmail)
      ) {
        throw new Error('Another account already uses this email.');
      }
      u.email = nextEmail;
    }

    if (payload.phone !== undefined) {
      const currentPhone = normalizePhone(u.phone);
      const rawPhone = payload.phone.trim();
      const nextPhone = rawPhone ? normalizePhone(rawPhone) : '';
      if (currentPhone && nextPhone !== currentPhone) {
        throw new Error('Registered phone number cannot be changed.');
      }
      if (rawPhone && nextPhone.length < 10) {
        throw new Error('Please enter a valid mobile number (e.g. 01XXXXXXXXX).');
      }
      if (
        nextPhone &&
        nextPhone !== currentPhone &&
        db.users.some((other) => other.id !== u.id && normalizePhone(other.phone) === nextPhone)
      ) {
        throw new Error('Another account already uses this phone number.');
      }
      u.phone = nextPhone;
    }

    if (payload.avatarUrl === null) {
      u.avatarUrl = undefined;
    } else if (payload.avatarUrl !== undefined) {
      const trimmed = payload.avatarUrl.trim();
      if (!trimmed) {
        u.avatarUrl = undefined;
      } else if (!isValidAvatarUrl(trimmed)) {
        throw new Error('Please provide a valid image link (https:// or /) or upload a smaller photo.');
      } else {
        u.avatarUrl = trimmed;
      }
    }

    if (payload.defaultAddress === null) {
      u.defaultAddress = null;
    } else if (payload.defaultAddress !== undefined) {
      u.defaultAddress = clone(payload.defaultAddress);
    }

    persistDb(db);
    return { user: clone(sanitizeUser(u)) };
  },

  // Admin
  adminOverview() {
    const db = loadLocalDb();
    requireAdmin(db);
    const activeOrders = db.orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = activeOrders.reduce((s, o) => s + o.grandTotal, 0);
    const newOrdersCount = db.orders.filter((o) => o.status === 'Pending').length;
    const pendingOrders = db.orders.filter((o) =>
      ['Pending', 'Confirmed', 'Preparing Gift', 'Packaging'].includes(o.status)
    ).length;
    const completedOrders = db.orders.filter((o) => o.status === 'Delivered').length;
    const lowStockProducts = db.catalog.products.filter((p) => p.stock <= 10 || p.inStock === false);

    return {
      stats: {
        totalOrders: db.orders.length,
        totalRevenue,
        newOrdersCount,
        pendingOrders,
        completedOrders,
        totalCustomers: db.users.length,
        totalAdmins: db.users.filter((u) => u.role === 'admin').length,
        totalProducts: db.catalog.products.length,
        lowStockCount: lowStockProducts.length,
      },
      lowStockProducts: clone(lowStockProducts),
      recentOrders: clone(db.orders.slice(0, 8)),
      customers: clone(db.users.map(sanitizeUser)),
      messages: clone(db.messages),
      coupons: clone(db.catalog.coupons),
    };
  },

  adminSetUserRole(userId: string, role: 'customer' | 'admin'): UserProfile {
    const db = loadLocalDb();
    const actor = requireAdmin(db);
    const target = db.users.find((u) => u.id === userId);
    if (!target) throw new Error('User not found.');
    if (target.id === actor.id && role !== 'admin') {
      throw new Error('You cannot remove admin access from your own active account.');
    }
    target.role = role;
    persistDb(db);
    return clone(sanitizeUser(target));
  },

  adminOrders(): Order[] {
    const db = loadLocalDb();
    requireAdmin(db);
    return clone(db.orders);
  },

  adminUpdateOrder(id: string, status: OrderStatus, notes?: string): Order {
    const db = loadLocalDb();
    requireAdmin(db);
    const ord = db.orders.find((o) => o.id === id);
    if (!ord) throw new Error('Order not found.');
    const nowIso = new Date().toISOString();
    ord.status = status;

    if (POST_CONFIRMED_STATUSES.includes(status)) {
      ord.confirmedAt = ord.confirmedAt || nowIso;
    } else if (status === 'Pending') {
      ord.confirmedAt = null;
    }

    if (notes !== undefined) ord.notes = notes;
    ord.updatedAt = nowIso;
    persistDb(db);
    return clone(ord);
  },

  adminCreateBox(box: Partial<GiftBoxItem>): GiftBoxItem {
    const db = loadLocalDb();
    requireAdmin(db);
    const image = requireImageUrl(box.image, 'Box image URL');
    const baseItem: GiftBoxItem = {
      id: uid('box'),
      name: box.name || 'New Gift Box',
      slug: slugify(box.name || 'new-gift-box'),
      dimensions: box.dimensions || '6 × 4 × 3 inches',
      shortDimensions: box.shortDimensions || '6/4/3',
      colorKey: box.colorKey || 'pink',
      colorName: box.colorName || box.name || 'Custom Box',
      basePrice: Number(box.basePrice) || 35,
      stock: Number(box.stock) || 20,
      capacityLabel: box.capacityLabel || 'Fits 4–6 small gifts',
      maxItems: Number(box.maxItems) || 6,
      isAvailable: box.isAvailable ?? true,
      image,
      description: box.description || 'Hand-assembled boutique gift box.',
      internalDimensions: box.internalDimensions,
      maxWeightKg: box.maxWeightKg !== undefined ? Number(box.maxWeightKg) : undefined,
      maxCapacityUnits: box.maxCapacityUnits !== undefined ? Number(box.maxCapacityUnits) : undefined,
      boxType: box.boxType,
    };
    const specs = getBoxPhysicalSpecs(baseItem);
    const item: GiftBoxItem = {
      ...baseItem,
      internalDimensions: specs.internalDimensions,
      maxWeightKg: specs.maxWeightKg,
      maxCapacityUnits: specs.maxCapacityUnits,
      boxType: specs.boxType,
    };
    db.catalog.boxes.push(item);
    persistDb(db);
    return clone(item);
  },

  adminUpdateBox(id: string, box: Partial<GiftBoxItem>): GiftBoxItem {
    const db = loadLocalDb();
    requireAdmin(db);
    const idx = db.catalog.boxes.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error('Box not found.');
    const prev = db.catalog.boxes[idx];
    const image = sanitizeImageUrlUpdate(box.image, prev.image);
    const merged: GiftBoxItem = { ...prev, ...box, id, image };
    const specs = getBoxPhysicalSpecs(merged);
    db.catalog.boxes[idx] = {
      ...merged,
      internalDimensions: specs.internalDimensions,
      maxWeightKg: specs.maxWeightKg,
      maxCapacityUnits: specs.maxCapacityUnits,
      boxType: specs.boxType,
    };
    persistDb(db);
    return clone(db.catalog.boxes[idx]);
  },

  adminDeleteBox(id: string): { ok: boolean } {
    const db = loadLocalDb();
    requireAdmin(db);
    db.catalog.boxes = db.catalog.boxes.filter((b) => b.id !== id);
    persistDb(db);
    return { ok: true };
  },

  adminCreatePaper(paper: Partial<WrappingPaper>): WrappingPaper {
    const db = loadLocalDb();
    requireAdmin(db);
    const image = requireImageUrl(paper.image, 'Wrapping paper image URL');
    const item: WrappingPaper = {
      id: uid('wrap'),
      name: paper.name || 'New Wrap',
      slug: slugify(paper.name || 'new-wrap'),
      color: paper.color || 'Blush',
      patternType: paper.patternType || 'solid-pink',
      swatchPrimary: paper.swatchPrimary || '#F2C6CE',
      swatchSecondary: paper.swatchSecondary || '#DF9EA9',
      price: Number(paper.price) || 45,
      stock: Number(paper.stock) || 50,
      isActive: paper.isActive ?? true,
      image,
      description: paper.description || 'Signature gift wrapping paper.',
    };
    db.catalog.wrappingPapers.push(item);
    persistDb(db);
    return clone(item);
  },

  adminUpdatePaper(id: string, paper: Partial<WrappingPaper>): WrappingPaper {
    const db = loadLocalDb();
    requireAdmin(db);
    const idx = db.catalog.wrappingPapers.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Wrapping paper not found.');
    const prev = db.catalog.wrappingPapers[idx];
    const image = sanitizeImageUrlUpdate(paper.image, prev.image);
    db.catalog.wrappingPapers[idx] = { ...prev, ...paper, id, image };
    persistDb(db);
    return clone(db.catalog.wrappingPapers[idx]);
  },

  adminDeletePaper(id: string): { ok: boolean } {
    const db = loadLocalDb();
    requireAdmin(db);
    db.catalog.wrappingPapers = db.catalog.wrappingPapers.filter((p) => p.id !== id);
    persistDb(db);
    return { ok: true };
  },

  adminUpdateRibbons(payload: {
    ribbonTypes?: RibbonType[];
    ribbonColors?: RibbonColor[];
    bowStyles?: BowStyle[];
  }) {
    const db = loadLocalDb();
    requireAdmin(db);
    if (payload.ribbonTypes) {
      db.catalog.ribbonTypes = clone(
        payload.ribbonTypes.map((r) => ({
          ...r,
          image: r.image ? requireImageUrl(r.image, `Ribbon "${r.name}" image URL`) : undefined,
        }))
      );
    }
    if (payload.ribbonColors) db.catalog.ribbonColors = clone(payload.ribbonColors);
    if (payload.bowStyles) {
      db.catalog.bowStyles = clone(
        payload.bowStyles.map((b) => ({
          ...b,
          image: b.image ? requireImageUrl(b.image, `Bow "${b.name}" image URL`) : undefined,
        }))
      );
    }
    persistDb(db);
    return {
      ribbonTypes: clone(db.catalog.ribbonTypes),
      ribbonColors: clone(db.catalog.ribbonColors),
      bowStyles: clone(db.catalog.bowStyles),
    };
  },

  adminCreateProduct(product: Partial<Product>): Product {
    const db = loadLocalDb();
    requireAdmin(db);
    const id = uid('prod');
    const inStockFlag = product.inStock ?? product.isAvailable ?? true;
    const defaultStock = inStockFlag ? Math.max(0, Number(product.stock ?? 20)) : 0;
    const companyName = (product.company ?? product.brand ?? '').trim();
    const weightText = (product.weight ?? '').trim();
    const variants =
      product.variants && product.variants.length > 0
        ? product.variants.map((v) => ({
            ...v,
            label: v.label || weightText || 'Standard',
            price: Math.max(0, Number(v.price) || 0),
            stock: inStockFlag ? Math.max(0, Number(v.stock ?? defaultStock)) : 0,
          }))
        : [
            {
              id: `${id}-v1`,
              label: weightText || 'Standard',
              price: Math.max(0, Number(product.basePrice) || 0),
              stock: defaultStock,
            },
          ];
    const parsedWeightGrams = (() => {
      if (product.weightGrams !== undefined) return Number(product.weightGrams);
      const match = weightText.match(/([\d.]+)\s*(kg|g|gm|ml|l)?/i);
      if (!match) return undefined;
      const val = parseFloat(match[1]);
      if (Number.isNaN(val)) return undefined;
      const unit = (match[2] || 'g').toLowerCase();
      if (unit === 'kg' || unit === 'l') return Math.round(val * 1000);
      return Math.round(val);
    })();
    const item: Product = {
      id,
      name: (product.name || 'New Gift Item').trim(),
      slug: slugify(`${product.name || 'item'}-${id.slice(-4)}`),
      brand: companyName || undefined,
      company: companyName || undefined,
      weight: weightText || undefined,
      inStock: inStockFlag,
      category: product.category || 'chocolates',
      subcategory: product.subcategory || companyName || '',
      description: (product.description ?? '').trim(),
      visualKey: product.visualKey || 'chocolate-bar',
      accentColor: product.accentColor || '#B86B77',
      secondaryColor: product.secondaryColor || '#F4EDE7',
      image: requireImageUrl(product.image, 'Product image URL'),
      basePrice: variants[0]?.price ?? Math.max(0, Number(product.basePrice) || 0),
      variants,
      stock: inStockFlag ? variants.reduce((s, v) => s + v.stock, 0) : 0,
      boxCompatibility: product.boxCompatibility || ['all'],
      compatibleBoxIds: product.compatibleBoxIds || product.boxCompatibility || ['all'],
      dimensionsCm: product.dimensionsCm,
      weightGrams: parsedWeightGrams,
      packingUnits: product.packingUnits,
      rotationAllowed: product.rotationAllowed,
      isInternalPackaging: product.isInternalPackaging,
      isAvailable: inStockFlag,
      isFeatured: product.isFeatured ?? false,
    };
    item.variants = item.variants.map((v) => {
      const specs = getVariantPhysicalSpecs(item, v);
      return {
        ...v,
        dimensionsCm: v.dimensionsCm ?? specs.dimensionsCm,
        weightGrams: v.weightGrams ?? parsedWeightGrams ?? specs.weightGrams,
        packingUnits: v.packingUnits ?? specs.packingUnits,
        rotationAllowed: v.rotationAllowed ?? specs.rotationAllowed,
        compatibleBoxIds: v.compatibleBoxIds ?? specs.compatibleBoxIds,
      };
    });
    db.catalog.products.unshift(item);
    persistDb(db);
    return clone(item);
  },

  adminUpdateProduct(id: string, product: Partial<Product>): Product {
    const db = loadLocalDb();
    requireAdmin(db);
    const idx = db.catalog.products.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Product not found.');
    const prev = db.catalog.products[idx];
    const nextInStock = product.inStock ?? product.isAvailable ?? prev.inStock ?? prev.isAvailable;
    const nextCompany =
      product.company !== undefined
        ? product.company.trim()
        : product.brand !== undefined
        ? product.brand.trim()
        : prev.company ?? prev.brand;
    const merged: Product = {
      ...prev,
      ...product,
      id,
      company: nextCompany || undefined,
      brand: nextCompany || undefined,
      inStock: nextInStock,
      isAvailable: nextInStock,
      description: product.description !== undefined ? product.description.trim() : prev.description,
      image: sanitizeImageUrlUpdate(product.image, prev.image),
    };
    if (product.variants) {
      merged.variants = product.variants.map((v) => {
        const specs = getVariantPhysicalSpecs(merged, v);
        return {
          ...v,
          dimensionsCm: v.dimensionsCm ?? specs.dimensionsCm,
          weightGrams: v.weightGrams ?? specs.weightGrams,
          packingUnits: v.packingUnits ?? specs.packingUnits,
          rotationAllowed: v.rotationAllowed ?? specs.rotationAllowed,
          compatibleBoxIds: v.compatibleBoxIds ?? specs.compatibleBoxIds,
        };
      });
      merged.stock = nextInStock ? merged.variants.reduce((s, v) => s + v.stock, 0) : 0;
      merged.basePrice = merged.variants[0]?.price ?? merged.basePrice;
    } else if (product.inStock !== undefined || product.isAvailable !== undefined) {
      merged.stock = nextInStock
        ? Math.max(merged.stock, merged.variants.reduce((s, v) => s + v.stock, 0) || 10)
        : 0;
    }
    db.catalog.products[idx] = merged;
    persistDb(db);
    return clone(merged);
  },

  adminDeleteProduct(id: string): { ok: boolean } {
    const db = loadLocalDb();
    requireAdmin(db);
    db.catalog.products = db.catalog.products.filter((p) => p.id !== id);
    persistDb(db);
    return { ok: true };
  },

  adminCreateReadyMade(box: Partial<ReadyMadeBox>): ReadyMadeBox {
    const db = loadLocalDb();
    requireAdmin(db);
    const id = uid('rm');
    const image = requireImageUrl(box.image, 'Ready-made box image URL');
    const item: ReadyMadeBox = {
      id,
      name: (box.name || 'New Gift Set').trim(),
      slug: slugify(`${box.name || 'gift-set'}-${id.slice(-4)}`),
      occasion: (box.occasion || 'Special Occasion').trim(),
      description: (box.description || '').trim(),
      price: Math.max(0, Number(box.price) || 0),
      originalPrice: box.originalPrice ? Number(box.originalPrice) : undefined,
      accentColor: box.accentColor || '#B86B77',
      image,
      boxId: box.boxId || db.catalog.boxes[0]?.id || '',
      wrappingPaperId: box.wrappingPaperId || db.catalog.wrappingPapers[0]?.id || '',
      ribbonTypeId: box.ribbonTypeId || db.catalog.ribbonTypes[0]?.id || '',
      ribbonColorId: box.ribbonColorId || db.catalog.ribbonColors[0]?.id || '',
      bowStyleId: box.bowStyleId || db.catalog.bowStyles[0]?.id || '',
      items: box.items || [],
      packagingExtras: box.packagingExtras || [],
      isFeatured: box.isFeatured ?? true,
      isAvailable: box.isAvailable ?? true,
    };
    db.catalog.readyMadeBoxes.unshift(item);
    persistDb(db);
    return clone(item);
  },

  adminUpdateReadyMade(id: string, box: Partial<ReadyMadeBox>): ReadyMadeBox {
    const db = loadLocalDb();
    requireAdmin(db);
    const idx = db.catalog.readyMadeBoxes.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Ready-made box not found.');
    const prev = db.catalog.readyMadeBoxes[idx];
    const image = sanitizeImageUrlUpdate(box.image, prev.image);
    db.catalog.readyMadeBoxes[idx] = { ...prev, ...box, id, image };
    persistDb(db);
    return clone(db.catalog.readyMadeBoxes[idx]);
  },

  adminDeleteReadyMade(id: string): { ok: boolean } {
    const db = loadLocalDb();
    requireAdmin(db);
    db.catalog.readyMadeBoxes = db.catalog.readyMadeBoxes.filter((r) => r.id !== id);
    persistDb(db);
    return { ok: true };
  },

  adminCreateCardDesign(card: Partial<CardDesign>): CardDesign {
    const db = loadLocalDb();
    requireAdmin(db);
    const image = requireImageUrl(card.image, 'Card design image URL');
    const item: CardDesign = {
      id: uid('card'),
      name: (card.name || 'New Card Design').trim(),
      tier: card.tier || 'basic',
      price: Math.max(0, Number(card.price) || 0),
      bgHex: card.bgHex || '#FAF6F2',
      borderHex: card.borderHex || '#E7DDD5',
      textHex: card.textHex || '#231F20',
      motif: card.motif || 'minimal',
      description: (card.description || '').trim(),
      image,
      isActive: card.isActive ?? true,
    };
    db.catalog.cardDesigns.push(item);
    persistDb(db);
    return clone(item);
  },

  adminUpdateCardDesign(id: string, card: Partial<CardDesign>): CardDesign {
    const db = loadLocalDb();
    requireAdmin(db);
    const idx = db.catalog.cardDesigns.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Card design not found.');
    const prev = db.catalog.cardDesigns[idx];
    const image = sanitizeImageUrlUpdate(card.image, prev.image);
    db.catalog.cardDesigns[idx] = { ...prev, ...card, id, image };
    persistDb(db);
    return clone(db.catalog.cardDesigns[idx]);
  },

  adminDeleteCardDesign(id: string): { ok: boolean } {
    const db = loadLocalDb();
    requireAdmin(db);
    db.catalog.cardDesigns = db.catalog.cardDesigns.filter((c) => c.id !== id);
    persistDb(db);
    return { ok: true };
  },

  adminCreateCategory(cat: Partial<ProductCategory>): ProductCategory {
    const db = loadLocalDb();
    requireAdmin(db);
    const image = requireImageUrl(cat.image, 'Category image URL');
    const item: ProductCategory = {
      id: uid('cat'),
      slug: slugify(cat.name || 'category'),
      name: cat.name || 'New Category',
      shortName: cat.shortName || cat.name || 'New',
      description: cat.description || '',
      displayOrder: db.catalog.categories.length + 1,
      isActive: true,
      image,
    };
    db.catalog.categories.push(item);
    persistDb(db);
    return clone(item);
  },

  adminUpdateCategory(id: string, cat: Partial<ProductCategory>): ProductCategory {
    const db = loadLocalDb();
    requireAdmin(db);
    const idx = db.catalog.categories.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Category not found.');
    const prev = db.catalog.categories[idx];
    const image = sanitizeImageUrlUpdate(cat.image, prev.image);
    db.catalog.categories[idx] = { ...prev, ...cat, id, image };
    persistDb(db);
    return clone(db.catalog.categories[idx]);
  },

  adminDeleteCategory(id: string): { ok: boolean } {
    const db = loadLocalDb();
    requireAdmin(db);
    db.catalog.categories = db.catalog.categories.filter((c) => c.id !== id);
    persistDb(db);
    return { ok: true };
  },

  adminCreateCoupon(coupon: Partial<Coupon>): Coupon {
    const db = loadLocalDb();
    requireAdmin(db);
    const item: Coupon = {
      id: uid('cpn'),
      code: (coupon.code || 'NEW10').trim().toUpperCase(),
      type: coupon.type || 'percent',
      value: Number(coupon.value) || 10,
      minSubtotal: Number(coupon.minSubtotal) || 0,
      isActive: coupon.isActive ?? true,
      description: coupon.description || '',
      usageCount: 0,
    };
    db.catalog.coupons.unshift(item);
    persistDb(db);
    return clone(item);
  },

  adminUpdateCoupon(id: string, coupon: Partial<Coupon>): Coupon {
    const db = loadLocalDb();
    requireAdmin(db);
    const idx = db.catalog.coupons.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Coupon not found.');
    db.catalog.coupons[idx] = { ...db.catalog.coupons[idx], ...coupon, id };
    persistDb(db);
    return clone(db.catalog.coupons[idx]);
  },

  adminDeleteCoupon(id: string): { ok: boolean } {
    const db = loadLocalDb();
    requireAdmin(db);
    db.catalog.coupons = db.catalog.coupons.filter((c) => c.id !== id);
    persistDb(db);
    return { ok: true };
  },

  adminUpdateDelivery(delivery: Partial<DeliverySettings>): DeliverySettings {
    const db = loadLocalDb();
    requireAdmin(db);
    db.catalog.delivery = { ...db.catalog.delivery, ...delivery };
    persistDb(db);
    return clone(db.catalog.delivery);
  },

  adminUpdateSettings(settings: Partial<SiteSettings>): SiteSettings {
    const db = loadLocalDb();
    requireAdmin(db);
    db.catalog.settings = { ...db.catalog.settings, ...settings };
    persistDb(db);
    return clone(db.catalog.settings);
  },

  adminResolveMessage(id: string, resolved: boolean): ContactMessage {
    const db = loadLocalDb();
    requireAdmin(db);
    const msg = db.messages.find((m) => m.id === id);
    if (!msg) throw new Error('Message not found.');
    msg.resolved = resolved;
    persistDb(db);
    return clone(msg);
  },

  adminCapacityReport(): CapacityReport {
    const db = loadLocalDb();
    requireAdmin(db);

    const boxUsageMap = new Map<string, { boxId: string; boxName: string; dimensions: string; count: number }>();
    const productMap = new Map<string, { productId: string; productName: string; quantity: number }>();
    let totalBoxes = 0;
    let totalUsagePercent = 0;
    let totalProductsCount = 0;

    for (const order of db.orders) {
      for (const item of order.items) {
        if (item.type !== 'custom-box' || !item.giftConfig) continue;
        const summary = calculateBoxCapacity(item.giftConfig, db.catalog);
        if (summary.box && summary.boxSpecs) {
          const prev = boxUsageMap.get(summary.box.id);
          const d = summary.boxSpecs.internalDimensions;
          boxUsageMap.set(summary.box.id, {
            boxId: summary.box.id,
            boxName: summary.box.name,
            dimensions: `${d.length} × ${d.width} × ${d.height} cm`,
            count: (prev?.count || 0) + item.quantity,
          });
          totalBoxes += item.quantity;
          totalUsagePercent += summary.capacityPercent * item.quantity;
          totalProductsCount += summary.itemCount * item.quantity;
        }
        for (const packed of summary.items) {
          if (packed.bucket !== 'selectedProducts') continue;
          const prev = productMap.get(packed.product.id);
          productMap.set(packed.product.id, {
            productId: packed.product.id,
            productName: packed.product.name,
            quantity: (prev?.quantity || 0) + packed.quantity * item.quantity,
          });
        }
      }
    }

    const failureCounts = new Map<CapacityErrorCode, number>();
    const logs = Array.isArray(db.capacityFailureLogs) ? db.capacityFailureLogs : [];
    for (const log of logs) {
      failureCounts.set(log.reason, (failureCounts.get(log.reason) || 0) + 1);
    }

    return {
      popularBoxes: Array.from(boxUsageMap.values()).sort((a, b) => b.count - a.count),
      avgCapacityUsagePercent: totalBoxes > 0 ? Math.round(totalUsagePercent / totalBoxes) : 0,
      avgProductsPerBox: totalBoxes > 0 ? Math.round((totalProductsCount / totalBoxes) * 10) / 10 : 0,
      topProducts: Array.from(productMap.values()).sort((a, b) => b.quantity - a.quantity).slice(0, 8),
      commonFailures: Array.from(failureCounts.entries())
        .map(([reason, count]) => ({ reason, label: ERROR_CODE_LABELS[reason] || reason, count }))
        .sort((a, b) => b.count - a.count),
      totalFailureEvents: logs.length,
    };
  },
};
