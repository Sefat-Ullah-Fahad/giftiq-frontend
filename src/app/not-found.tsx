'use client';

import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export default function NotFound() {
  const { tr, num } = useLanguage();
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <p className="text-xs font-medium uppercase tracking-wider text-[#8A756E]">{num(404)}</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#231F20]">
        {tr('Page not found', 'পেজটি খুঁজে পাওয়া যায়নি')}
      </h1>
      <p className="mt-2 text-sm text-[#6F6561]">
        {tr(
          "The page you are looking for doesn't exist or may have moved.",
          'আপনি যে পেজটি খুঁজছেন, সেটি নেই অথবা অন্য জায়গায় সরানো হয়েছে।'
        )}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="px-6 py-3 text-sm font-semibold text-white bg-[#B86B77] hover:bg-[#9F5561] rounded-lg transition-colors"
        >
          {tr('Return Home', 'হোমে ফিরে যান')}
        </Link>
        <Link
          href="/builder"
          className="px-5 py-3 text-sm font-medium text-[#231F20] bg-white border border-[#E7DDD5] hover:border-[#B86B77] rounded-lg transition-colors"
        >
          {tr('Build a gift box', 'গিফট বক্স সাজান')}
        </Link>
      </div>
    </div>
  );
}
