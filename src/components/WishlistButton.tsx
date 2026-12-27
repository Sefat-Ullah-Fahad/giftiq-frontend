'use client';

import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';

/** Heart toggle that saves/removes a product from the signed-in user's wishlist. */
export function WishlistButton({
  productId,
  className = '',
  size = 'md',
}: {
  productId: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const { isInWishlist, toggleWishlist } = useStore();
  const { tr } = useLanguage();
  const [busy, setBusy] = useState(false);
  const saved = isInWishlist(productId);
  const dim = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
  const icon = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? tr('Remove from wishlist', 'উইশলিস্ট থেকে সরান') : tr('Save to wishlist', 'উইশলিস্টে রাখুন')}
      title={saved ? tr('Remove from wishlist', 'উইশলিস্ট থেকে সরান') : tr('Save to wishlist', 'উইশলিস্টে রাখুন')}
      disabled={busy}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        setBusy(true);
        try {
          await toggleWishlist(productId);
        } finally {
          setBusy(false);
        }
      }}
      className={`${dim} inline-flex items-center justify-center rounded-full bg-white/95 border border-[#E7DDD5] shadow-xs hover:border-[#B86B77] transition-colors cursor-pointer disabled:opacity-60 ${className}`}
    >
      <Heart
        className={`${icon} ${saved ? 'fill-[#B86B77] text-[#B86B77]' : 'text-[#6F6561]'}`}
      />
    </button>
  );
}
