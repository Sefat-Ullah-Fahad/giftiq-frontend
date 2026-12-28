import type { AppNotification } from '@/types';

type Fmt = {
  tr: (en: string, bn: string) => string;
  num: (v: string | number) => string;
  price: (amount: number) => string;
  statusLabel: (status: string) => string;
};

/** Title and one-line text for a notification, in the visitor's language. */
export function describeNotification(n: AppNotification, f: Fmt): { title: string; body: string } {
  const d = n.data;
  const s = (key: string) => String(d[key] ?? '');
  const orderNo = s('orderNumber');
  switch (n.type) {
    case 'order_new':
      return {
        title: f.tr('New order', 'নতুন অর্ডার'),
        body: f.tr(
          `${orderNo} from ${s('customer')} · ${f.price(Number(d.total ?? 0))}`,
          `${s('customer')}-এর অর্ডার ${orderNo} · ${f.price(Number(d.total ?? 0))}`
        ),
      };
    case 'order_cancelled':
      return {
        title: f.tr('Order cancelled', 'অর্ডার বাতিল'),
        body: f.tr(`${s('customer')} cancelled ${orderNo}.`, `${s('customer')} ${orderNo} অর্ডারটি বাতিল করেছেন।`),
      };
    case 'message_new':
      return {
        title: f.tr('New message', 'নতুন মেসেজ'),
        body: f.tr(`${s('customer')}: ${s('subject')}`, `${s('customer')}: ${s('subject')}`),
      };
    case 'stock_low': {
      const name = s('variant') ? `${s('name')} (${s('variant')})` : s('name');
      return {
        title: f.tr('Low stock', 'স্টক কমে গেছে'),
        body: f.tr(
          `${name}: only ${s('stock')} left.`,
          `${name}: আর মাত্র ${f.num(s('stock'))}টি আছে।`
        ),
      };
    }
    case 'stock_out': {
      const name = s('variant') ? `${s('name')} (${s('variant')})` : s('name');
      return {
        title: f.tr('Out of stock', 'স্টক শেষ'),
        body: f.tr(`${name} has run out.`, `${name} শেষ হয়ে গেছে।`),
      };
    }
    case 'order_status':
      return {
        title: f.tr('Order update', 'অর্ডার আপডেট'),
        body: f.tr(
          `Your order ${orderNo} is now ${f.statusLabel(s('status'))}.`,
          `আপনার অর্ডার ${orderNo}: ${f.statusLabel(s('status'))}।`
        ),
      };
    case 'message_reply':
      return {
        title: f.tr('New reply', 'নতুন উত্তর'),
        body: f.tr(`We replied to "${s('subject')}".`, `"${s('subject')}" মেসেজের উত্তর দেওয়া হয়েছে।`),
      };
    default:
      return { title: f.tr('Notification', 'নোটিফিকেশন'), body: '' };
  }
}

/** Fired on window when new notifications arrive, so open pages can reload their data. */
export const NOTIFICATIONS_EVENT = 'giftiq:notifications';
export type NotificationsEvent = CustomEvent<AppNotification[]>;
