export type BoxColorKey = 'kraft' | 'white' | 'black' | 'pink' | 'premium';

export interface DimensionsCm {
  length: number;
  width: number;
  height: number;
}

export interface GiftBoxItem {
  id: string;
  name: string;
  slug: string;
  dimensions: string; // e.g. "6 × 4 × 3 inches"
  shortDimensions: string; // e.g. "6/4/3"
  internalDimensions?: DimensionsCm; // internal cm dimensions used for packing fit checks
  maxWeightKg?: number; // max allowed weight in kg
  maxCapacityUnits?: number; // max packing units
  boxType?: 'Rigid' | 'Corrugated' | 'Magnetic' | 'Custom';
  colorKey: BoxColorKey;
  colorName: string;
  basePrice: number; // BDT
  stock: number;
  capacityLabel: string; // e.g. "Fits 3–5 small gifts"
  maxItems: number;
  isLongBox?: boolean;
  isAvailable: boolean;
  image?: string;
  imagePosition?: string;
  description: string;
}

export interface WrappingPaper {
  id: string;
  name: string;
  slug: string;
  color: string;
  patternType:
    | 'solid-pink'
    | 'floral'
    | 'red-heart'
    | 'luxury-gold'
    | 'silver-metallic'
    | 'white-minimal'
    | 'black-luxury'
    | 'kraft-brown'
    | 'birthday'
    | 'anniversary'
    | 'holiday'
    | 'cartoon'
    | 'polka-dot'
    | 'marble'
    | 'luxury-printed';
  swatchPrimary: string;
  swatchSecondary: string;
  price: number; // 0 means free option
  stock: number;
  isActive: boolean;
  image?: string;
  imagePosition?: string;
  description: string;
}

export interface RibbonType {
  id: string;
  name: string;
  price: number;
  textureStyle: 'satin' | 'double-satin' | 'velvet' | 'organza' | 'grosgrain' | 'silk' | 'metallic' | 'luxury';
  description: string;
  isAvailable: boolean;
  image?: string;
  imagePosition?: string;
}

export interface RibbonColor {
  id: string;
  name: string;
  hex: string;
  sheenHex: string;
  isAvailable: boolean;
}

export interface BowStyle {
  id: string;
  name: string;
  price: number;
  description: string;
  isAvailable: boolean;
  styleKey: 'classic' | 'double' | 'luxury-large' | 'minimal' | 'butterfly';
  image?: string;
}

export type CategorySlug =
  | 'chocolates'
  | 'fashion'
  | 'beauty'
  | 'stationery'
  | 'lifestyle'
  | 'flowers'
  | 'birthday'
  | 'packaging';

export interface ProductCategory {
  id: string;
  slug: CategorySlug | string;
  name: string;
  shortName: string;
  description: string;
  stepNumber?: number;
  displayOrder: number;
  isActive: boolean;
  image?: string;
  /** Where the category appears in the gift box builder: shop only, a gift step, or the packaging extras step. */
  builderRole?: CategoryBuilderRole;
}

export type CategoryBuilderRole = 'none' | 'gifts' | 'extras';

export interface ProductVariant {
  id: string;
  label: string; // e.g. "Small (23g)", "3 Pieces", "Rose Gold"
  price: number; // BDT
  stock: number;
  sku?: string;
  dimensionsCm?: DimensionsCm;
  weightGrams?: number;
  packingUnits?: number;
  compatibleBoxIds?: string[]; // ['all'] or specific GiftBoxItem.id[]
  rotationAllowed?: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand?: string;
  company?: string;
  weight?: string;
  inStock?: boolean;
  category: string; // matches ProductCategory.slug
  subcategory?: string;
  description: string;
  visualKey: string; // drives rich studio artwork component
  accentColor: string;
  secondaryColor: string;
  image?: string; // optional uploaded/custom image URL
  basePrice: number;
  variants: ProductVariant[];
  stock: number;
  boxCompatibility: string[]; // 'all' or specific box dimensions
  compatibleBoxIds?: string[]; // ['all'] or specific GiftBoxItem.id[]
  dimensionsCm?: DimensionsCm;
  weightGrams?: number;
  packingUnits?: number;
  rotationAllowed?: boolean;
  isInternalPackaging?: boolean; // true for fillers/tissue consuming box space; false for external tags/stickers
  dimensions?: string;
  isAvailable: boolean;
  isFeatured?: boolean;
}

export interface CardDesign {
  id: string;
  name: string;
  tier: 'basic' | 'premium' | 'custom';
  price: number;
  bgHex: string;
  borderHex: string;
  textHex: string;
  motif: 'minimal' | 'floral' | 'birthday' | 'love' | 'anniversary' | 'thankyou' | 'congrats' | 'photo';
  description: string;
  image?: string;
  isActive: boolean;
}

export interface MessageCardConfig {
  designId: string | null;
  message: string;
  toName: string;
  fromName: string;
  fontFamily: 'serif' | 'sans' | 'script';
  fontSize: 'sm' | 'md' | 'lg';
  fontColor: string;
  alignment: 'left' | 'center' | 'right';
}

export interface SelectedProductItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface GiftBoxConfig {
  id: string;
  boxId: string | null;
  wrappingPaperId: string | null;
  ribbonTypeId: string | null;
  ribbonColorId: string | null;
  bowStyleId: string | null;
  selectedProducts: SelectedProductItem[]; // steps 4-10
  packagingExtras: SelectedProductItem[]; // step 12
  messageCard: MessageCardConfig;
}

export interface ReadyMadeBox {
  id: string;
  name: string;
  slug: string;
  occasion: string;
  description: string;
  price: number;
  originalPrice?: number;
  accentColor: string;
  image?: string;
  boxId: string;
  wrappingPaperId: string;
  ribbonTypeId: string;
  ribbonColorId: string;
  bowStyleId: string;
  items: SelectedProductItem[];
  packagingExtras: SelectedProductItem[];
  isFeatured: boolean;
  isAvailable: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  isActive: boolean;
  description: string;
  usageCount: number;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  /** ISO time after which the coupon stops giving a discount (the coupon itself is kept). */
  expiresAt?: string | null;
}

export interface DeliverySettings {
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  freeDeliveryThreshold: number;
  estimatedInsideDhaka: string;
  estimatedOutsideDhaka: string;
}

export interface SiteSettings {
  storeName: string;
  tagline: string;
  contactPhone: string;
  contactEmail: string;
  address: string;
  announcementBar: string;
  showAnnouncement: boolean;
  basicCardPrice: number;
  premiumCardPrice: number;
  customCardPrice: number;
  /** Alert the admin when a product option's stock falls to this number or below. Default 5. */
  lowStockThreshold?: number;
  /** Optional builder steps; each is on unless set to false. */
  builderWrapEnabled?: boolean;
  builderRibbonEnabled?: boolean;
  builderCardEnabled?: boolean;
}

export type NotificationType =
  | 'order_new'
  | 'order_cancelled'
  | 'message_new'
  | 'stock_low'
  | 'stock_out'
  | 'order_status'
  | 'message_reply';

export interface AppNotification {
  id: string;
  type: NotificationType;
  data: Record<string, string | number | boolean | null>;
  read: boolean;
  createdAt: string;
}

export interface CartEntry {
  id: string;
  type: 'custom-box' | 'ready-made' | 'single-product';
  title: string;
  quantity: number;
  unitPrice: number;
  giftConfig?: GiftBoxConfig;
  readyMadeId?: string;
  productId?: string;
  variantId?: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing Gift'
  | 'Packaging'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cod';
export type OrderPaymentMethod = PaymentMethod | 'bkash' | 'nagad' | 'online';

export interface DeliveryInfo {
  senderName: string;
  senderPhone: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  division: string;
  district: string;
  areaType?: 'city-corporation' | 'upazila';
  cityCorporation?: string;
  thana?: string;
  union?: string;
  ward?: string;
  area: string;
  postalCode: string;
  deliveryDate: string;
  instructions: string;
  zone: 'inside-dhaka' | 'outside-dhaka';
}

export interface Order {
  id: string;
  orderNumber: string;
  confirmedAt?: string | null;
  userId?: string | null;
  items: CartEntry[];
  delivery: DeliveryInfo;
  paymentMethod: OrderPaymentMethod;
  paymentReference?: string;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  couponCode?: string | null;
  grandTotal: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface SavedAddress {
  division: string;
  district: string;
  areaType?: 'city-corporation' | 'upazila';
  cityCorporation?: string;
  thana?: string;
  union?: string;
  ward?: string;
  area: string;
  postalCode: string;
  recipientAddress: string;
  zone: 'inside-dhaka' | 'outside-dhaka';
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  defaultAddress?: SavedAddress | null;
  authProvider?: 'email' | 'phone' | 'google';
  role: 'customer' | 'admin';
  savedBoxes: GiftBoxConfig[];
  createdAt: string;
}

export type ContactTopic = 'order' | 'delivery' | 'custom' | 'payment' | 'account' | 'other';

/** A support message from a customer, with the admin's reply once answered. */
export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
  resolved: boolean;
  userId: string | null;
  topic: ContactTopic | string;
  orderNumber: string;
  reply: string | null;
  repliedAt: string | null;
}

export interface CatalogSnapshot {
  boxes: GiftBoxItem[];
  wrappingPapers: WrappingPaper[];
  ribbonTypes: RibbonType[];
  ribbonColors: RibbonColor[];
  bowStyles: BowStyle[];
  categories: ProductCategory[];
  products: Product[];
  cardDesigns: CardDesign[];
  readyMadeBoxes: ReadyMadeBox[];
  coupons: Coupon[];
  delivery: DeliverySettings;
  settings: SiteSettings;
}

export type PageRoute =
  | 'home'
  | 'builder'
  | 'shop'
  | 'categories'
  | 'product'
  | 'ready-made'
  | 'about'
  | 'contact'
  | 'faq'
  | 'cart'
  | 'checkout'
  | 'account'
  | 'admin';
