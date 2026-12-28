import type { ContactTopic } from '@/types';

type Tr = (en: string, bn: string) => string;

export const CONTACT_TOPICS: ContactTopic[] = ['order', 'delivery', 'custom', 'payment', 'account', 'other'];

/** Short label for a support topic, in the current language. */
export function topicLabel(topic: string, tr: Tr): string {
  switch (topic) {
    case 'order':
      return tr('An order I placed', 'আমার একটি অর্ডার');
    case 'delivery':
      return tr('Delivery', 'ডেলিভারি');
    case 'custom':
      return tr('Custom or bulk order', 'কাস্টম বা বেশি পরিমাণে অর্ডার');
    case 'payment':
      return tr('Payment or price', 'পেমেন্ট বা দাম');
    case 'account':
      return tr('My account', 'আমার অ্যাকাউন্ট');
    default:
      return tr('Something else', 'অন্য কিছু');
  }
}
