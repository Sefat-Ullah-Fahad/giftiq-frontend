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
      title: tr('Track every order', 'প্রতিটি অর্ডার ট্র্যাক করুন'),
      text: tr('Live status from confirmation to doorstep.', 'কনফার্মেশন থেকে ডেলিভারি পর্যন্ত লাইভ আপডেট।'),
    },
    {
      icon: Bookmark,
      title: tr('Save your gift boxes', 'গিফট বক্স সেভ করুন'),
      text: tr('Reopen a design and order it again anytime.', 'যেকোনো সময় ডিজাইন খুলে আবার অর্ডার করুন।'),
    },
    {
      icon: ShoppingBag,
      title: tr('Your bag, on every device', 'সব ডিভাইসে একই ব্যাগ'),
      text: tr('Start on your phone, finish on your laptop.', 'ফোনে শুরু করে ল্যাপটপে শেষ করুন।'),
    },
    {
      icon: Heart,
      title: tr('Wishlist favourites', 'পছন্দের তালিকা'),
      text: tr('Keep the gifts you love in one place.', 'পছন্দের উপহারগুলো এক জায়গায় রাখুন।'),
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
          {tr('Every gift, beautifully yours.', 'প্রতিটি উপহার, একদম আপনার মতো।')}
        </h2>
        <p className="mt-3 text-[0.9375rem] text-white/70 leading-relaxed max-w-sm">
          {tr(
            'One account keeps your orders, saved boxes and bag together.',
            'একটি অ্যাকাউন্টেই থাকবে আপনার অর্ডার, সেভ করা বক্স ও ব্যাগ।'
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
