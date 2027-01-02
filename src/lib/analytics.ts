// Sends GA4 e-commerce events. Does nothing when Google Analytics is not set up.

export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
  item_category?: string;
  item_variant?: string;
}

type Gtag = (command: 'event', name: string, params: Record<string, unknown>) => void;

export function trackEvent(name: string, params: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  if (typeof gtag !== 'function') return;
  try {
    gtag('event', name, params);
  } catch {
    // Analytics must never break the shop.
  }
}

export function trackEcommerce(
  name: 'view_item' | 'add_to_cart' | 'begin_checkout' | 'purchase',
  items: AnalyticsItem[],
  extra: Record<string, unknown> = {}
): void {
  const value = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  trackEvent(name, { currency: 'BDT', value, items, ...extra });
}
