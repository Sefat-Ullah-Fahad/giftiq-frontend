'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { api, type ProductReviewSummary } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { Button, Input, Textarea } from '@/components/ui';
import type { Order } from '@/types';

/** True when one of the user's Delivered orders contains this product (directly or inside a gift box). */
function hasReceivedProduct(orders: Order[], productId: string): boolean {
  return orders.some(
    (o) =>
      o.status === 'Delivered' &&
      o.items.some(
        (it) =>
          it.productId === productId ||
          it.giftConfig?.selectedProducts?.some((p) => p.productId === productId) ||
          it.giftConfig?.packagingExtras?.some((p) => p.productId === productId)
      )
  );
}

function Stars({ value, className = 'w-4 h-4' }: { value: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${className} ${n <= Math.round(value) ? 'fill-[#E0A43A] text-[#E0A43A]' : 'text-[#D9CFC8]'}`}
        />
      ))}
    </span>
  );
}

export function ProductReviews({ productId }: { productId: string }) {
  const { user, notify, navigate } = useStore();
  const { tr, num } = useLanguage();

  const [summary, setSummary] = useState<ProductReviewSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [canReview, setCanReview] = useState(false);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      setSummary(await api.getProductReviews(productId));
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error && err.message ? err.message : 'We couldn’t load reviews right now.');
    }
  }, [productId]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    if (!user) {
      setCanReview(false);
      return;
    }
    let cancelled = false;
    api
      .myOrders()
      .then((orders) => {
        if (!cancelled) setCanReview(hasReceivedProduct(orders, productId));
      })
      .catch(() => {
        if (!cancelled) setCanReview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.submitReview(productId, { rating, title: title.trim(), comment: comment.trim() });
      notify(tr('Thank you! Your review was saved.', 'ধন্যবাদ! আপনার রিভিউ সেভ হয়েছে।'), 'success');
      setTitle('');
      setComment('');
      await loadReviews();
    } catch (err) {
      notify(
        tr(
          err instanceof Error && err.message ? err.message : 'We couldn’t save your review. Please try again.',
          'রিভিউ সেভ করা যায়নি। আবার চেষ্টা করুন।'
        ),
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-14 pt-10 border-t border-[#E7DDD5]">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <h2 className="font-display text-2xl font-semibold text-[#231F20]">
          {tr('Customer Reviews', 'কাস্টমার রিভিউ')}
        </h2>
        {summary && summary.count > 0 && (
          <div className="flex items-center gap-2 text-sm text-[#5A514D]">
            <Stars value={summary.average} />
            <span className="font-semibold text-[#231F20]">{num(summary.average)}</span>
            <span>
              {tr(`(${summary.count} review${summary.count === 1 ? '' : 's'})`, `(${num(summary.count)}টি রিভিউ)`)}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          {loadError && (
            <p className="text-sm text-[#9E3D47]">{tr(loadError, 'এই মুহূর্তে রিভিউ লোড করা যায়নি।')}</p>
          )}
          {summary && summary.reviews.length === 0 && !loadError && (
            <p className="text-sm text-[#6F6561] bg-white border border-[#E7DDD5] rounded-xl p-4">
              {tr('No reviews yet.', 'এখনো কোনো রিভিউ নেই।')}
            </p>
          )}
          {summary?.reviews.map((r) => (
            <article key={r.id} className="bg-white border border-[#E7DDD5] rounded-xl p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Stars value={r.rating} className="w-3.5 h-3.5" />
                <span className="text-xs text-[#6F6561]">{formatDate(r.createdAt)}</span>
              </div>
              {r.title && <p className="font-semibold text-sm text-[#231F20]">{r.title}</p>}
              {r.comment && <p className="text-sm text-[#5A514D] whitespace-pre-line">{r.comment}</p>}
              <p className="text-xs text-[#8A756E]">— {r.authorName}</p>
            </article>
          ))}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E7DDD5] rounded-xl p-4 sm:p-5">
          {!user ? (
            <div className="space-y-3 text-sm text-[#6F6561]">
              <p>{tr('Sign in to write a review.', 'রিভিউ লিখতে সাইন ইন করুন।')}</p>
              <Button variant="outline" size="sm" onClick={() => navigate('account')}>
                {tr('Sign in', 'সাইন ইন')}
              </Button>
            </div>
          ) : !canReview ? (
            <p className="text-sm text-[#6F6561]">
              {tr(
                'You can review this item once an order with it has been delivered to you.',
                'এই পণ্যসহ আপনার কোনো অর্ডার ডেলিভারি হলে তারপর রিভিউ দিতে পারবেন।'
              )}
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <p className="font-semibold text-sm text-[#231F20]">{tr('Write a review', 'রিভিউ লিখুন')}</p>
              <div className="flex items-center gap-1" role="radiogroup" aria-label={tr('Rating', 'রেটিং')}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n}`}
                    onClick={() => setRating(n)}
                    className="cursor-pointer p-0.5"
                  >
                    <Star
                      className={`w-6 h-6 ${n <= rating ? 'fill-[#E0A43A] text-[#E0A43A]' : 'text-[#D9CFC8]'}`}
                    />
                  </button>
                ))}
              </div>
              <Input
                id="review-title"
                label={tr('Title (optional)', 'শিরোনাম (ঐচ্ছিক)')}
                value={title}
                maxLength={120}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Textarea
                id="review-comment"
                label={tr('Your review (optional)', 'আপনার রিভিউ (ঐচ্ছিক)')}
                value={comment}
                maxLength={2000}
                rows={4}
                onChange={(e) => setComment(e.target.value)}
              />
              <Button type="submit" size="sm" loading={submitting}>
                {tr('Submit review', 'রিভিউ জমা দিন')}
              </Button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
