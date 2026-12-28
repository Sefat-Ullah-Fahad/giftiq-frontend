'use client';

import React, { memo } from 'react';
import { AlertTriangle, CheckCircle2, Package, Scale } from 'lucide-react';
import { formatDimsCm, formatWeight, type CapacityStatus, type CapacitySummary } from '@/lib/capacityEngine';
import { useLanguage } from '@/context/LanguageContext';

const STATUS_BN: Record<CapacityStatus, { label: string; message: string }> = {
  normal: { label: 'জায়গা আছে', message: 'বক্সে এখনো যথেষ্ট জায়গা আছে।' },
  warning: { label: 'জায়গা কমে আসছে', message: 'বক্স ভরে আসছে, বুঝে পণ্য যোগ করুন।' },
  'almost-full': { label: 'প্রায় পূর্ণ', message: 'বক্সে আর অল্প জায়গা বাকি।' },
  full: { label: 'বক্স পূর্ণ', message: 'বক্সে আর জায়গা নেই। বড় বক্স বেছে নিন বা পণ্য কমান।' },
};

const STATUS_STYLES: Record<
  CapacityStatus,
  {
    bar: string;
    track: string;
    badge: string;
    text: string;
    border: string;
    bg: string;
  }
> = {
  normal: {
    bar: 'bg-[#2E7D5B]',
    track: 'bg-[#E9F2EE]',
    badge: 'bg-[#E9F2EE] text-[#1F5C41]',
    text: 'text-[#1F5C41]',
    border: 'border-[#DCEAE3]',
    bg: 'bg-[#F8FCFA]',
  },
  warning: {
    bar: 'bg-[#D99B26]',
    track: 'bg-[#FBF1DA]',
    badge: 'bg-[#FBF1DA] text-[#8A5A00]',
    text: 'text-[#8A5A00]',
    border: 'border-[#EED8A1]',
    bg: 'bg-[#FFFCF4]',
  },
  'almost-full': {
    bar: 'bg-[#D96B27]',
    track: 'bg-[#FBE6D9]',
    badge: 'bg-[#FBE6D9] text-[#9B3D08]',
    text: 'text-[#9B3D08]',
    border: 'border-[#F2C3A7]',
    bg: 'bg-[#FFF8F4]',
  },
  full: {
    bar: 'bg-[#B42336]',
    track: 'bg-[#F9DDE1]',
    badge: 'bg-[#F9DDE1] text-[#8B1A29]',
    text: 'text-[#8B1A29]',
    border: 'border-[#EBB8BF]',
    bg: 'bg-[#FDF4F5]',
  },
};

export const CapacityProgressStrip = memo(function CapacityProgressStrip({
  summary,
}: {
  summary: CapacitySummary;
}) {
  if (!summary.box) return null;
  const style = STATUS_STYLES[summary.status];
  return (
    <div className="w-full">
      <div className={`h-1.5 w-full rounded-full overflow-hidden ${style.track}`}>
        <div
          className={`h-full transition-all duration-300 ${style.bar}`}
          style={{ width: `${Math.min(100, summary.effectivePercent)}%` }}
        />
      </div>
    </div>
  );
});

export const CapacityMonitor = memo(function CapacityMonitor({
  summary,
  onSwitchBox,
  compact = false,
}: {
  summary: CapacitySummary;
  onSwitchBox?: () => void;
  compact?: boolean;
}) {
  const { tr, num, lang } = useLanguage();
  if (!summary.box || !summary.boxSpecs) {
    return (
      <div className="rounded-xl border border-dashed border-[#D9CCC1] bg-[#FAF6F2] p-3 text-xs text-[#6F6561]">
        {tr(
          'Pick a gift box in Step 01 to unlock live space and weight tracking.',
          'জায়গা ও ওজন দেখতে ধাপ ০১-এ একটি গিফট বক্স বেছে নিন।'
        )}
      </div>
    );
  }

  const style = STATUS_STYLES[summary.status];
  const spaceBarColor =
    summary.capacityPercent >= 100
      ? 'bg-[#B42336]'
      : summary.capacityPercent >= 90
      ? 'bg-[#D96B27]'
      : summary.capacityPercent >= 70
      ? 'bg-[#D99B26]'
      : 'bg-[#2E7D5B]';
  const weightBarColor =
    summary.weightPercent >= 100
      ? 'bg-[#B42336]'
      : summary.weightPercent >= 90
      ? 'bg-[#D96B27]'
      : summary.weightPercent >= 70
      ? 'bg-[#D99B26]'
      : 'bg-[#7A6B65]';

  const hasOverLimit =
    summary.usedCapacityUnits > summary.maxCapacityUnits ||
    summary.usedWeightGrams > summary.maxWeightGrams ||
    summary.incompatibleItems.length > 0;

  return (
    <div className={`rounded-xl border ${style.border} ${style.bg} ${compact ? 'p-3' : 'p-3.5'} space-y-2.5`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            {hasOverLimit || summary.status === 'full' ? (
              <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${style.text}`} />
            ) : (
              <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${style.text}`} />
            )}
            <span className={`text-xs font-semibold ${style.text}`}>{lang === 'bn' ? STATUS_BN[summary.status].label : summary.statusLabel}</span>
            <span className={`px-1.5 py-0.5 rounded text-[0.625rem] font-semibold tabular-nums ${style.badge}`}>
              {num(summary.effectivePercent)}%
            </span>
          </div>
          <p className="mt-0.5 text-[0.6875rem] text-[#6F6561]">
            {hasOverLimit && summary.incompatibleItems.length > 0
              ? tr(
                  `${summary.incompatibleItems.length} item${summary.incompatibleItems.length === 1 ? ' is' : 's are'} too large for this box.`,
                  `${num(summary.incompatibleItems.length)}টি পণ্য এই বক্সের জন্য বড়।`
                )
              : lang === 'bn'
              ? STATUS_BN[summary.status].message
              : summary.statusMessage}
          </p>
        </div>

        {onSwitchBox && (summary.status !== 'normal' || hasOverLimit) && (
          <button
            type="button"
            onClick={onSwitchBox}
            className="text-[0.6875rem] font-semibold text-[#B86B77] underline hover:text-[#231F20] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {tr('Bigger Box', 'বড় বক্স')}
          </button>
        )}
      </div>

      {/* Space Capacity Bar */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[0.6875rem]">
          <span className="inline-flex items-center gap-1 font-medium text-[#3C3532]">
            <Package className="w-3 h-3 text-[#8A756E] shrink-0" />
            {tr('Space used', 'ব্যবহৃত জায়গা')}
          </span>
          <span className="tabular-nums text-[#5A514D]">
            <strong>{num(summary.usedCapacityUnits)}</strong> / {num(summary.maxCapacityUnits)} {tr('units', 'ইউনিট')}{' '}
            <span className="text-[#8A7E79]">
              ({tr(`${summary.remainingCapacityUnits} left`, `বাকি ${num(summary.remainingCapacityUnits)}`)})
            </span>
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/90 border border-black/5 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${spaceBarColor}`}
            style={{ width: `${Math.min(100, summary.capacityPercent)}%` }}
          />
        </div>
      </div>

      {/* Weight Limit Bar */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[0.6875rem]">
          <span className="inline-flex items-center gap-1 font-medium text-[#3C3532]">
            <Scale className="w-3 h-3 text-[#8A756E] shrink-0" />
            {tr('Weight limit', 'ওজনের সীমা')}
          </span>
          <span className="tabular-nums text-[#5A514D]">
            <strong>{formatWeight(summary.usedWeightGrams)}</strong> / {formatWeight(summary.maxWeightGrams)}{' '}
            <span className="text-[#8A7E79]">
              ({tr(`${formatWeight(summary.remainingWeightGrams)} left`, `বাকি ${formatWeight(summary.remainingWeightGrams)}`)})
            </span>
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/90 border border-black/5 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${weightBarColor}`}
            style={{ width: `${Math.min(100, summary.weightPercent)}%` }}
          />
        </div>
      </div>

      {!compact && (
        <p className="text-[0.625rem] text-[#7D726E] pt-0.5 tabular-nums">
          {tr('Inside space', 'ভেতরের মাপ')}: {formatDimsCm(summary.boxSpecs.internalDimensions)}
        </p>
      )}
    </div>
  );
});
