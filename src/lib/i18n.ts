export type Language = 'en' | 'bn';

export const BRAND_NAME = 'Giftiq';
export const BRAND_EMAIL = 'care@giftiq.com';
export const ADMIN_EMAIL = 'admin@giftiq.com';
export const DEFAULT_COUPON = 'GIFTIQ10';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatNumberForLang(value: string | number, lang: Language): string {
  return lang === 'bn' ? toBnDigits(value) : String(value);
}

export function formatPriceForLang(amount: number, lang: Language): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = safe.toLocaleString('en-US');
  return lang === 'bn' ? `৳ ${toBnDigits(formatted)}` : `৳ ${formatted}`;
}

export const STATUS_BN: Record<string, string> = {
  Pending: 'অপেক্ষমাণ',
  Confirmed: 'নিশ্চিত',
  'Preparing Gift': 'গিফট তৈরি হচ্ছে',
  Packaging: 'প্যাকেজিং চলছে',
  Shipped: 'পাঠানো হয়েছে',
  Delivered: 'ডেলিভারি সম্পন্ন',
  Cancelled: 'বাতিল',
};

export const STEP_LABELS_BN: Record<number, { label: string; short: string }> = {
  1: { label: 'গিফট বক্স নির্বাচন করুন', short: 'বক্স' },
  2: { label: 'র‍্যাপিং পেপার', short: 'র‍্যাপ' },
  3: { label: 'রিবন ও বো', short: 'রিবন' },
  4: { label: 'চকলেট ও মিষ্টি', short: 'চকলেট' },
  5: { label: 'ফ্যাশন ও এক্সেসরিজ', short: 'ফ্যাশন' },
  6: { label: 'ফুল ও সাজসজ্জা', short: 'ফুল' },
  7: { label: 'মেসেজ কার্ড', short: 'কার্ড' },
  8: { label: 'প্যাকেজিং এক্সট্রা', short: 'এক্সট্রা' },
};

export const CATEGORY_BN: Record<string, { name: string; short: string }> = {
  chocolates: { name: 'চকলেট ও মিষ্টি', short: 'চকলেট' },
  fashion: { name: 'ফ্যাশন ও এক্সেসরিজ', short: 'ফ্যাশন' },
  jewelry: { name: 'গহনা ও এক্সেসরিজ', short: 'গহনা' },
  flowers: { name: 'ফুল ও সাজসজ্জা', short: 'ফুল' },
  beauty: { name: 'বিউটি ও সেলফ-কেয়ার', short: 'বিউটি' },
  stationery: { name: 'স্টেশনারি ও ডায়েরি', short: 'স্টেশনারি' },
  mugs: { name: 'মগ ও পানীয়ের পাত্র', short: 'মগ' },
  birthday: { name: 'বার্থডে ও পার্টি', short: 'পার্টি' },
  packaging: { name: 'প্যাকেজিং এক্সট্রা', short: 'প্যাকেজিং' },
  snacks: { name: 'স্ন্যাকস ও ট্রিটস', short: 'স্ন্যাকস' },
  fragrance: { name: 'পারফিউম ও সুগন্ধি', short: 'সুগন্ধি' },
  keepsakes: { name: 'কিপসেক ও গিফট', short: 'কিপসেক' },
};

export const ANNOUNCEMENT_BN =
  '৳ ৩,৫০০ টাকার বেশি কাস্টম গিফট বক্সে ঢাকা জুড়ে ফ্রি ডেলিভারি';
