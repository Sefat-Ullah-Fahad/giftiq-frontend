'use client';

import React, { memo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { Button } from './Button';

/**
 * Branded loading animation: a gift box in the site's primary rose colour.
 * The lid lifts, the bow pops up, sparkles twinkle and the box settles again – on loop.
 * Pure SVG + CSS keyframes (see "gift-loader" in globals.css), no assets to download.
 */
export const PageLoader = memo(function PageLoader({
  label,
  fullScreen = false,
}: {
  label?: string;
  fullScreen?: boolean;
}) {
  const { tr } = useLanguage();
  const text = label ?? tr('Loading…', 'লোড হচ্ছে…');

  return (
    <div
      role="status"
      aria-live="polite"
      className={`${fullScreen ? 'fixed inset-0 z-[80] bg-[#FCF9F6]' : 'min-h-[60vh]'} flex flex-col items-center justify-center gap-5 px-4`}
    >
      <div className="gift-loader relative w-36 h-36 sm:w-44 sm:h-44 xl:w-52 xl:h-52">
        <span className="gl-glow" aria-hidden="true" />
        <svg viewBox="0 0 160 160" className="relative w-full h-full overflow-visible" aria-hidden="true">
          {/* ground shadow */}
          <ellipse className="gl-shadow" cx="80" cy="140" rx="42" ry="6" fill="#231F20" opacity="0.12" />

          {/* sparkles */}
          <g fill="#B86B77">
            <path className="gl-spark gl-s1" d="M24 52l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
            <path className="gl-spark gl-s2" d="M136 40l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5z" />
            <path className="gl-spark gl-s3" d="M128 96l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
          </g>

          <g className="gl-box">
            {/* body */}
            <rect x="38" y="78" width="84" height="58" rx="6" fill="#B86B77" />
            <rect x="38" y="78" width="84" height="58" rx="6" fill="url(#glShade)" />
            <rect x="73" y="78" width="14" height="58" fill="#F7ECEE" />
            <rect x="73" y="78" width="14" height="58" fill="#FFFFFF" opacity="0.35" />

            {/* lid (animated) */}
            <g className="gl-lid">
              <rect x="32" y="62" width="96" height="20" rx="5" fill="#9F5561" />
              <rect x="32" y="62" width="96" height="20" rx="5" fill="url(#glShade)" />
              <rect x="73" y="62" width="14" height="20" fill="#F7ECEE" />
              {/* bow */}
              <g className="gl-bow">
                <path d="M80 62c-6-18-26-20-28-9s14 14 28 9z" fill="#F7ECEE" stroke="#E8CCD1" strokeWidth="1.5" />
                <path d="M80 62c6-18 26-20 28-9s-14 14-28 9z" fill="#F7ECEE" stroke="#E8CCD1" strokeWidth="1.5" />
                <circle cx="80" cy="60" r="5" fill="#E8CCD1" />
              </g>
            </g>
          </g>

          <defs>
            <linearGradient id="glShade" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
              <stop offset="1" stopColor="#000" stopOpacity="0.14" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="flex flex-col items-center gap-2">
        <p className="font-display text-base sm:text-lg xl:text-xl font-medium text-[#231F20] text-center">{text}</p>
        <div className="gl-bar" aria-hidden="true">
          <span />
        </div>
      </div>
    </div>
  );
});

/**
 * Shown by a page while the backend catalog is not available yet.
 * Loading → the animated loader. Failed → a clear message with a retry button.
 */
export function CatalogPending({ label }: { label?: string }) {
  const { loading, error, refreshCatalog } = useStore();
  const { tr } = useLanguage();

  if (loading || !error) return <PageLoader label={label} />;

  return (
    <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="font-display text-2xl font-semibold text-[#231F20]">
        {tr('We couldn’t load this page', 'পেজটি লোড করা যায়নি')}
      </h1>
      <p className="text-sm text-[#6F6561]">
        {tr(error, 'এই মুহূর্তে তথ্য লোড করা যাচ্ছে না। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।')}
      </p>
      <Button onClick={() => void refreshCatalog()}>{tr('Try again', 'আবার চেষ্টা করুন')}</Button>
    </div>
  );
}
