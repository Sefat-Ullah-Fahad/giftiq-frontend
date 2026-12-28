'use client';

import React, { memo, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/ui';

const HERO_SLIDES = [
  {
    src: '/assets/aistudio/Gemini_Generated_Image__15__1efd3b79.jpeg',
    alt: 'Open blush pink magnetic gift box with chocolates, perfume, silk pouch, pearl earrings, and note card',
    objectPosition: '68% center',
  },
  {
    src: '/assets/aistudio/Gemini_Generated_Image__16__3f3c74f9.jpeg',
    alt: 'Bespoke gift wrapping table with botanical paper rolls, satin ribbon spools, brass scissors, and ribboned boxes',
    objectPosition: '68% center',
  },
  {
    src: '/assets/aistudio/Gemini_Generated_Image__17__8269ea0e.jpeg',
    alt: 'Round blush hatbox gift hamper with roses, jewelry, wax-sealed card, perfume, and dark chocolates',
    objectPosition: '70% center',
  },
  {
    src: '/assets/aistudio/Gemini_Generated_Image__14__345ea952.jpeg',
    alt: 'Blush keepsake box with artisan truffles, pearl necklace, mini perfumes, and stacked ribboned gift boxes',
    objectPosition: '68% center',
  },
];

const HeroDots = memo(function HeroDots({
  total,
  active,
  onSelect,
}: {
  total: number;
  active: number;
  onSelect: (idx: number) => void;
}) {
  return (
    <div className="absolute bottom-5 left-0 right-0 z-20 flex items-center justify-center gap-2">
      {Array.from({ length: total }).map((_, idx) => {
        const isActive = idx === active;
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSelect(idx)}
            aria-label={`Show slide ${idx + 1}`}
            aria-current={isActive ? 'true' : undefined}
            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              isActive ? 'w-8 bg-white' : 'w-2.5 bg-white/45 hover:bg-white/75'
            }`}
          />
        );
      })}
    </div>
  );
});

export const HeroSlider = memo(function HeroSlider() {
  const { catalog, navigate } = useStore();
  const { tr, num } = useLanguage();
  const [activeSlide, setActiveSlide] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => window.clearInterval(id);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 45) {
      setActiveSlide((prev) =>
        delta < 0
          ? (prev + 1) % HERO_SLIDES.length
          : (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
      );
    }
    touchStartX.current = null;
  };

  const boxCount = catalog?.boxes.filter((b) => b.isAvailable).length ?? 7;
  const wrapCount = catalog?.wrappingPapers.filter((w) => w.isActive).length ?? 5;

  return (
    <section
      className="hero-full-screen relative w-full flex items-center overflow-hidden bg-[#161112]"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Featured gift boxes showcase"
    >
      {HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === activeSlide;
        return (
          <div
            key={slide.src}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? 'opacity-100 z-0' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <img
              src={slide.src}
              alt={slide.alt}
              referrerPolicy="no-referrer"
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : 'low'}
              decoding={idx === 0 ? 'sync' : 'async'}
              className={`w-full h-full object-cover transition-transform duration-[5500ms] ease-out ${
                isActive ? 'scale-105' : 'scale-100'
              }`}
              style={{ objectPosition: slide.objectPosition }}
            />
          </div>
        );
      })}

      {/* Darkened scrim + directional gradient overlay for crisp text readability while keeping gift boxes bright */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-[#161112]/28" />
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#161112]/88 via-[#161112]/62 to-[#161112]/35 sm:bg-gradient-to-r sm:from-[#161112]/88 sm:via-[#161112]/60 sm:to-[#161112]/16" />

      <div className="hero-wrap relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:py-16 lg:py-20 2xl:py-12">
        <div className="max-w-2xl xl:max-w-3xl">
          <p className="text-xs sm:text-[0.8125rem] xl:text-base font-medium tracking-[0.12em] uppercase text-[#F7DCE1] mb-3 sm:mb-4 xl:mb-5">
            {tr('Giftiq · Bespoke Gifting Studio · Dhaka', 'Giftiq · কাস্টম গিফট স্টুডিও · ঢাকা')}
          </p>
          <h1 className="type-hero text-white text-balance drop-shadow-md">
            {tr(
              'Build your own gift box, every detail your way.',
              'নিজের মতো করে গিফট বক্স সাজান, প্রতিটি পছন্দ আপনার।'
            )}
          </h1>
          <p className="hero-lead mt-4 sm:mt-5 xl:mt-6 text-[0.9375rem] sm:text-base xl:text-xl text-[#FAF5F1]/92 leading-[1.6] max-w-xl xl:max-w-2xl">
            {tr(
              'Choose the exact box dimensions, pair fine wrapping paper with satin ribbon, add chocolates, jewelry, self-care, and a handwritten note card — priced transparently in Bangladeshi Taka.',
              'পছন্দের বক্সের সাইজ বেছে নিন, প্রিমিয়াম র‍্যাপিং পেপার ও সাটিন রিবন মেলান, চকলেট, জুয়েলারি, সেলফ-কেয়ার ও মেসেজ কার্ড যোগ করুন — প্রতিটি দাম একদম স্পষ্টভাবে টাকায় দেওয়া আছে।'
            )}
          </p>

          <div className="hero-cta mt-6 sm:mt-8 xl:mt-10 flex flex-col min-[460px]:flex-row min-[460px]:items-center gap-2.5 sm:gap-4">
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate('builder', { step: 1 })}
              rightIcon={<ArrowRight className="w-4 h-4 xl:w-5 xl:h-5" />}
              className="w-full min-[460px]:w-auto shadow-lg shadow-black/25 xl:text-lg xl:px-9 xl:py-4.5 xl:rounded-2xl"
            >
              {tr('Start Building Your Box', 'বক্স সাজানো শুরু করুন')}
            </Button>
            <Button
              variant="glass"
              size="lg"
              onClick={() => navigate('ready-made')}
              className="w-full min-[460px]:w-auto xl:text-lg xl:px-9 xl:py-4.5 xl:rounded-2xl"
            >
              {tr('Browse Ready-Made', 'রেডি-মেড বক্স দেখুন')}
            </Button>
          </div>

          <div className="hero-stats mt-8 sm:mt-11 xl:mt-12 2xl:mt-10 pt-5 sm:pt-7 xl:pt-7 border-t border-white/25 grid grid-cols-3 gap-2.5 min-[400px]:gap-4 sm:gap-6 max-w-md xl:max-w-xl">
            <div className="min-w-0">
              <p className="text-xl min-[400px]:text-2xl sm:text-[1.75rem] font-semibold leading-tight text-white tabular-nums xl:text-4xl">
                {num(boxCount)}
              </p>
              <p className="text-xs sm:text-[0.8125rem] xl:text-base text-[#F5ECE6]/90 mt-1 leading-snug">
                {tr('Unique box styles', 'বক্সের ধরন')}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xl min-[400px]:text-2xl sm:text-[1.75rem] font-semibold leading-tight text-white tabular-nums xl:text-4xl">
                {num(wrapCount)}
              </p>
              <p className="text-xs sm:text-[0.8125rem] xl:text-base text-[#F5ECE6]/90 mt-1 leading-snug">
                {tr('Bow wrap designs', 'র‍্যাপিং ডিজাইন')}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xl min-[400px]:text-2xl sm:text-[1.75rem] font-semibold leading-tight text-white tabular-nums xl:text-4xl">
                {num('120+')}
              </p>
              <p className="text-xs sm:text-[0.8125rem] xl:text-base text-[#F5ECE6]/90 mt-1 leading-snug">
                {tr('Curated gifts', 'বাছাইকৃত গিফট')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <HeroDots total={HERO_SLIDES.length} active={activeSlide} onSelect={setActiveSlide} />
    </section>
  );
});
