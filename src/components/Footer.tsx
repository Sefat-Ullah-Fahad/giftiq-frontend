'use client';

import React, { memo } from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { BRAND_EMAIL } from '@/lib/i18n';
import { BrandMark } from '@/components/BrandMark';

export const Footer = memo(function Footer() {
  const { catalog } = useStore();
  const { tr, num } = useLanguage();
  const s = catalog?.settings;

  return (
    <footer className="border-t border-[#E7DDD5] bg-[#F4EDE7]/60 mt-14 sm:mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
        <div>
          <BrandMark size="lg" wordmarkClassName="text-2xl" />
          <p className="mt-3 text-sm text-[#6F6561] leading-relaxed max-w-xs">
            {tr(
              `${s?.tagline || 'Every Gift, Your Way.'} Thoughtfully assembled custom gift boxes delivered across Dhaka and all 64 districts of Bangladesh.`,
              'প্রতিটি উপহার, আপনার মতো করে। যত্ন সহকারে তৈরি কাস্টম গিফট বক্স ঢাকা ও বাংলাদেশের ৬৪ জেলায় ডেলিভারি করা হয়।'
            )}
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-[#231F20] mb-4">
            {tr('Gifting', 'গিফটিং')}
          </h4>
          <ul className="space-y-2.5 text-sm text-[#6F6561]">
            <li>
              <Link href="/builder" className="hover:text-[#231F20]">
                {tr('Build Your Gift Box', 'গিফট বক্স তৈরি করুন')}
              </Link>
            </li>
            <li>
              <Link href="/ready-made" className="hover:text-[#231F20]">
                {tr('Ready-Made Boxes', 'রেডি-মেড বক্স')}
              </Link>
            </li>
            <li>
              <Link href="/shop" className="hover:text-[#231F20]">
                {tr('Shop All Gifts', 'সব গিফট দেখুন')}
              </Link>
            </li>
            <li>
              <Link href="/categories" className="hover:text-[#231F20]">
                {tr('Gift Categories', 'গিফট ক্যাটাগরি')}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-[#231F20] mb-4">
            {tr('Customer Care', 'কাস্টমার কেয়ার')}
          </h4>
          <ul className="space-y-2.5 text-sm text-[#6F6561]">
            <li>
              <Link href="/account" className="hover:text-[#231F20]">
                {tr('My Account', 'আমার অ্যাকাউন্ট')}
              </Link>
            </li>
            <li>
              <Link href="/track" className="hover:text-[#231F20]">
                {tr('Track Order', 'অর্ডার ট্র্যাক করুন')}
              </Link>
            </li>
            <li>
              <Link href="/about#faq" className="hover:text-[#231F20]">
                {tr('FAQ', 'সাধারণ প্রশ্নোত্তর')}
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-[#231F20]">
                {tr('About Us', 'আমাদের সম্পর্কে')}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[#231F20]">
                {tr('Contact Us', 'যোগাযোগ করুন')}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-[#231F20] mb-4">
            {tr('Studio', 'স্টুডিও')}
          </h4>
          <div className="space-y-2 text-sm text-[#6F6561] leading-relaxed break-words">
            <p>
              {tr(
                s?.address || 'House 18, Road 11, Banani, Dhaka 1213',
                'বাসা ১৮, রোড ১১, বনানী, ঢাকা ১২১৩, বাংলাদেশ'
              )}
            </p>
            <p className="tabular-nums">{s?.contactPhone || '+880 1711-000842'}</p>
            <p>{s?.contactEmail || BRAND_EMAIL}</p>
            <div className="pt-2">
              <Link
                href="/admin"
                className="text-xs font-medium text-[#6F6561] underline underline-offset-4 hover:text-[#231F20]"
              >
                {tr('Admin Dashboard', 'অ্যাডমিন ড্যাশবোর্ড')}
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#E7DDD5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-20 md:pb-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs text-[#6F6561]">
          <span suppressHydrationWarning>
            © {num(new Date().getFullYear())} Giftiq.{' '}
            {tr('All rights reserved.', 'সর্বস্বত্ব সংরক্ষিত।')}
          </span>
          <span>
            {tr(
              'Currency: Bangladeshi Taka (৳ BDT) · Inside & Outside Dhaka Delivery',
              'মুদ্রা: বাংলাদেশি টাকা (৳) · ঢাকা ও ঢাকার বাইরে ডেলিভারি'
            )}
          </span>
        </div>
      </div>
    </footer>
  );
});
