'use client';

import React from 'react';
import { Bookmark, Heart, Package, ShoppingBag } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

/** Brand panel shown beside the sign-in form on large screens. */
export function AuthShowcase({ storeName = 'Giftiq' }: { storeName?: string }) {
  const { tr } = useLanguage();
  const perks = [
    {
      icon: Package,
      title: tr('See your orders', 'অর্ডারের খবর'),
      text: tr('Check where each order is, from confirmation to delivery.', 'অর্ডার নিশ্চিত হওয়া থেকে ডেলিভারি পর্যন্ত, কোনটা কোথায় আছে দেখুন।'),
    },
    {
      icon: Bookmark,
      title: tr('Save your gift boxes', 'গিফট বক্স সেভ করুন'),
      text: tr('Open a saved box later and order it whenever you want.', 'সেভ করা বক্স পরে খুলে যখন খুশি অর্ডার করুন।'),
    },
    {
      icon: ShoppingBag,
      title: tr('Your bag, on every device', 'সব ডিভাইসে একই ব্যাগ'),
      text: tr('Add items on your phone and order from your laptop.', 'ফোনে ব্যাগে যোগ করে ল্যাপটপ থেকে অর্ডার করুন।'),
    },
    {
      icon: Heart,
      title: tr('Wishlist', 'পছন্দের তালিকা'),
      text: tr('Keep the gifts you like in one place.', 'ভালো লাগা উপহারগুলো এক জায়গায় রেখে দিন।'),
    },
  ];

  return (
    <div className="relative h-full overflow-hidden rounded-3xl bg-[#231F20] text-white p-10 xl:p-12 flex flex-col">
      {/* Soft decorative light */}
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#B86B77]/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-[#C9A27E]/15 blur-3xl"
      />

      <div className="relative">
        <p className="font-brand text-sm text-white/70">{storeName}</p>
        <h2 className="mt-6 font-display text-[2.125rem] xl:text-[2.5rem] font-semibold leading-tight text-balance">
          {tr('Everything in one account.', 'সবকিছু এক অ্যাকাউন্টে।')}
        </h2>
        <p className="mt-3 text-[0.9375rem] text-white/70 leading-relaxed max-w-sm">
          {tr(
            'Your orders, saved boxes, bag and our replies to your messages stay here.',
            'আপনার অর্ডার, সেভ করা বক্স, ব্যাগ আর বার্তার উত্তর, সব এখানেই থাকবে।'
          )}
        </p>
      </div>

      <ul className="relative mt-10 space-y-5">
        {perks.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-start gap-4">
            <span className="w-10 h-10 shrink-0 rounded-xl bg-white/10 ring-1 ring-white/15 flex items-center justify-center">
              <Icon className="w-[18px] h-[18px] text-[#F2C6CE]" />
            </span>
            <div className="min-w-0">
              <p className="text-[0.9375rem] font-semibold">{title}</p>
              <p className="text-sm text-white/60 leading-relaxed">{text}</p>
            </div>
          </li>
        ))}
      </ul>

      {/* Wrapped gift illustration */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 150"
        className="relative mt-auto pt-10 w-56 self-end opacity-95"
      >
        <rect x="30" y="58" width="160" height="86" rx="8" fill="#F4EDE7" />
        <rect x="22" y="40" width="176" height="28" rx="6" fill="#FCF9F6" />
        <rect x="100" y="40" width="20" height="104" fill="#B86B77" />
        <rect x="22" y="48" width="176" height="10" fill="#B86B77" opacity="0.9" />
        <path d="M110 40 C 82 8, 54 22, 74 38 Z" fill="#D4919C" />
        <path d="M110 40 C 138 8, 166 22, 146 38 Z" fill="#D4919C" />
        <circle cx="110" cy="38" r="8" fill="#9F5561" />
      </svg>
    </div>
  );
}
