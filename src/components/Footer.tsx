'use client';

import React, { memo } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import { BrandMark } from '@/components/BrandMark';

export const Footer = memo(function Footer() {
  const { tr, num } = useLanguage();

  return (
    <footer className="border-t border-[#E7DDD5] bg-[#F4EDE7]/60 mt-14 sm:mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
        <div>
          <BrandMark size="lg" wordmarkClassName="text-2xl" />
          <p className="mt-3 text-sm text-[#6F6561] leading-relaxed max-w-xs">
            {tr(
              'Build your own gift box or pick a ready-made one. Delivery across Bangladesh, cash on delivery.',
              'নিজের পছন্দে গিফট বক্স সাজান, অথবা রেডি-মেড বক্স বেছে নিন। সারা বাংলাদেশে ডেলিভারি, টাকা দেবেন ডেলিভারির সময়।'
            )}
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-[#231F20] mb-4">
            {tr('Shop', 'কেনাকাটা')}
          </h4>
          <ul className="space-y-2.5 text-sm text-[#6F6561]">
            <li>
              <Link href="/builder" className="hover:text-[#231F20]">
                {tr('Build Your Gift Box', 'গিফট বক্স সাজান')}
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
                {tr('FAQ', 'প্রশ্ন ও উত্তর')}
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
            {tr('Need help?', 'সাহায্য দরকার?')}
          </h4>
          <p className="text-sm text-[#6F6561] leading-relaxed max-w-xs">
            {tr(
              'For a question or a problem with an order, sign in and send us a message. Our reply will be in your account.',
              'কোনো প্রশ্ন বা অর্ডারে সমস্যা থাকলে সাইন ইন করে আমাদের বার্তা পাঠান। উত্তর পাবেন আপনার অ্যাকাউন্টে।'
            )}
          </p>
          <Link
            href="/contact"
            className="mt-4 inline-flex items-center rounded-xl border border-[#D8CBBF] bg-white px-4 py-2 text-sm font-medium text-[#231F20] hover:border-[#B86B77] transition-colors"
          >
            {tr('Send a message', 'বার্তা পাঠান')}
          </Link>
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
              'Prices in Bangladeshi Taka (৳) · Cash on delivery',
              'সব দাম বাংলাদেশি টাকায় (৳) · ক্যাশ অন ডেলিভারি'
            )}
          </span>
        </div>
      </div>
    </footer>
  );
});
