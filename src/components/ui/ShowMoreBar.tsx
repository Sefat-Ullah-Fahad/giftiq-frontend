'use client';

import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from './Button';

export interface ShowMoreBarProps {
  shownCount: number;
  totalCount: number;
  pageSize?: number;
  itemLabel?: string;
  allLabel?: string;
  onShowMore: () => void;
  onShowAll: () => void;
  onShowLess?: () => void;
  className?: string;
}

/**
 * Consistent 8-item pagination bar with "View More", "All Products", and "Show Less" actions.
 */
export function ShowMoreBar({
  shownCount,
  totalCount,
  pageSize = 8,
  itemLabel = 'items',
  allLabel,
  onShowMore,
  onShowAll,
  onShowLess,
  className = '',
}: ShowMoreBarProps) {
  const { tr, num, isBn } = useLanguage();
  if (totalCount <= pageSize) return null;

  const remaining = Math.max(0, totalCount - shownCount);
  const canShowLess = shownCount > pageSize && Boolean(onShowLess);
  const nextBatch = Math.min(pageSize, remaining);

  return (
    <div
      className={`mt-6 sm:mt-8 pt-5 border-t border-[#EDE4DC] flex flex-col items-center gap-3 text-center ${className}`}
    >
      <p className="text-xs text-[#6F6561] tabular-nums">
        {isBn ? (
          <>
            <strong className="text-[#231F20]">{num(totalCount)}</strong>টির মধ্যে{' '}
            <strong className="text-[#231F20]">{num(Math.min(shownCount, totalCount))}</strong>টি {itemLabel} দেখানো
            হচ্ছে
          </>
        ) : (
          <>
            Showing <strong className="text-[#231F20]">{Math.min(shownCount, totalCount)}</strong> of{' '}
            <strong className="text-[#231F20]">{totalCount}</strong> {itemLabel}
          </>
        )}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2.5 w-full sm:w-auto">
        {remaining > 0 && (
          <>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={onShowMore}
              rightIcon={<ChevronDown className="w-4 h-4" />}
              className="rounded-xl flex-1 sm:flex-initial min-w-[165px]"
            >
              {tr(`Show More (${nextBatch})`, `আরও দেখুন (${num(nextBatch)})`)}
            </Button>
            {remaining > nextBatch && (
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={onShowAll}
                className="rounded-xl flex-1 sm:flex-initial min-w-[140px]"
              >
                {allLabel || tr(`All ${itemLabel} (${totalCount})`, `সবগুলো (${num(totalCount)})`)}
              </Button>
            )}
          </>
        )}

        {canShowLess && remaining === 0 && (
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onShowLess}
            rightIcon={<ChevronUp className="w-4 h-4" />}
            className="rounded-xl"
          >
            {tr('Show Less', 'কম দেখুন')}
          </Button>
        )}
      </div>
    </div>
  );
}
