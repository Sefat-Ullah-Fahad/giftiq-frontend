'use client';

import React, { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, ArrowLeft, ArrowRight, Check, ShoppingBag, X } from 'lucide-react';
import type { BoxFullAlert } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatDimsCm, formatWeight, type BoxUpgradeOption } from '@/lib/capacityEngine';
import type { GiftBoxItem } from '@/types';
import { Button, HorizontalScrollRow, PriceText } from '@/components/ui';

export interface BuilderStepDef {
  num: number;
  label: string;
  short: string;
  category?: string;
  required?: boolean;
}

export const BUILDER_STEPS: BuilderStepDef[] = [
  { num: 1, label: 'Select Gift Box', short: 'Box', required: true },
  { num: 2, label: 'Wrapping Paper', short: 'Wrap' },
  { num: 3, label: 'Ribbon & Bow', short: 'Ribbon' },
  { num: 4, label: 'Chocolates & Sweets', short: 'Chocolates', category: 'chocolates' },
  { num: 5, label: 'Fashion & Accessories', short: 'Fashion', category: 'fashion' },
  { num: 6, label: 'Flowers & Decor', short: 'Flowers', category: 'flowers' },
  { num: 7, label: 'Message Card', short: 'Message' },
  { num: 8, label: 'Packaging Extras', short: 'Extras', category: 'packaging' },
];

export const TOTAL_BUILDER_STEPS = BUILDER_STEPS.length;
export const MESSAGE_CARD_STEP = 7;
export const PACKAGING_EXTRAS_STEP = 8;

export const BuilderStepRail = memo(function BuilderStepRail({
  activeStep,
  hasBox,
  isCompleted,
  onGoStep,
}: {
  activeStep: number;
  hasBox: boolean;
  isCompleted: (num: number) => boolean;
  onGoStep: (num: number) => void;
}) {
  const { tr, num, stepShort } = useLanguage();
  return (
    <>
      {/* Mobile horizontal step strip */}
      <div className="lg:hidden min-w-0 w-full -mt-1 mb-1">
        <HorizontalScrollRow activeKey={activeStep} ariaLabel={tr('Gift box builder steps', 'গিফট বক্স বিল্ডারের ধাপসমূহ')}>
          {BUILDER_STEPS.map((st) => {
            const active = st.num === activeStep;
            const done = isCompleted(st.num);
            const locked = st.num > 1 && !hasBox;
            return (
              <button
                key={st.num}
                type="button"
                data-active={active ? 'true' : 'false'}
                aria-current={active ? 'step' : undefined}
                onClick={() => onGoStep(st.num)}
                className={`inline-flex items-center gap-2 h-10 pl-1.5 pr-3.5 rounded-full text-[0.8125rem] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#231F20] border-[#231F20] text-white shadow-sm'
                    : done
                    ? 'bg-[#FBF4F5] border-[#E8CCD1] text-[#231F20]'
                    : locked
                    ? 'bg-white border-[#EDE5DE] text-[#A69B96]'
                    : 'bg-white border-[#E7DDD5] text-[#5A514D]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-[0.6875rem] font-semibold tabular-nums ${
                    active
                      ? 'bg-white/15 text-white'
                      : done
                      ? 'bg-[#B86B77] text-white'
                      : 'bg-[#F4EDE7] text-[#8A7E79]'
                  }`}
                >
                  {done && !active ? <Check className="w-3.5 h-3.5" /> : num(st.num)}
                </span>
                <span>{stepShort(st.num, st.short)}</span>
              </button>
            );
          })}
        </HorizontalScrollRow>
      </div>

      {/* Desktop vertical stepper */}
      <aside className="hidden lg:block lg:col-span-2 sticky top-24">
        <nav
          aria-label={tr('Gift box builder steps', 'গিফট বক্স বিল্ডারের ধাপসমূহ')}
          className="bg-white border border-[#E7DDD5] rounded-2xl p-2"
        >
          <ol>
            {BUILDER_STEPS.map((st, idx) => {
              const active = st.num === activeStep;
              const done = isCompleted(st.num);
              const locked = st.num > 1 && !hasBox;
              const isLast = idx === BUILDER_STEPS.length - 1;
              const status = done
                ? tr('Done', 'সম্পন্ন')
                : st.required
                ? tr('Required', 'আবশ্যিক')
                : tr('Optional', 'ঐচ্ছিক');
              return (
                <li key={st.num} className="relative">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-[25px] top-[42px] bottom-[-6px] w-px ${
                        done ? 'bg-[#E3B9C0]' : 'bg-[#EDE5DE]'
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onGoStep(st.num)}
                    aria-current={active ? 'step' : undefined}
                    className={`relative w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                      active ? 'bg-[#F7F1EC]' : 'hover:bg-[#FAF6F2]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 shrink-0 rounded-full inline-flex items-center justify-center text-[0.6875rem] font-semibold tabular-nums transition-colors ${
                        active
                          ? 'bg-[#231F20] text-white ring-4 ring-[#231F20]/10'
                          : done
                          ? 'bg-[#B86B77] text-white'
                          : locked
                          ? 'bg-white border border-[#E7DDD5] text-[#B3A8A2]'
                          : 'bg-white border border-[#D9CCC1] text-[#6F6561]'
                      }`}
                    >
                      {done && !active ? <Check className="w-3.5 h-3.5" /> : num(st.num)}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-[0.8125rem] leading-tight truncate ${
                          active
                            ? 'font-semibold text-[#231F20]'
                            : locked
                            ? 'text-[#A69B96]'
                            : 'font-medium text-[#3F3835]'
                        }`}
                      >
                        {stepShort(st.num, st.short)}
                      </span>
                      <span
                        className={`block text-[0.6875rem] leading-tight mt-0.5 ${
                          done ? 'text-[#B86B77]' : st.required ? 'text-[#9F5561]' : 'text-[#A0938D]'
                        }`}
                      >
                        {status}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </aside>
    </>
  );
});

export const BuilderStepNav = memo(function BuilderStepNav({
  step,
  onPrev,
  onNext,
  onFinish,
}: {
  step: number;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
}) {
  const { tr, num, stepShort } = useLanguage();
  const nextDef = BUILDER_STEPS.find((s) => s.num === step + 1);
  return (
    <div className="mt-8 pt-6 border-t border-[#E7DDD5] flex items-center justify-between gap-3">
      <Button
        variant="outline"
        size="md"
        disabled={step === 1}
        onClick={onPrev}
        leftIcon={<ArrowLeft className="w-4 h-4" />}
        className="h-12 px-4 sm:px-5 rounded-xl"
      >
        <span className="hidden min-[400px]:inline">{tr('Previous', 'পূর্ববর্তী')}</span>
        <span className="min-[400px]:hidden">{tr('Back', 'পেছনে')}</span>
      </Button>

      <span className="hidden sm:inline text-xs text-[#8A7E79] tabular-nums">
        {tr(`Step ${step} of ${TOTAL_BUILDER_STEPS}`, `ধাপ ${num(step)} / ${num(TOTAL_BUILDER_STEPS)}`)}
      </span>

      {step < TOTAL_BUILDER_STEPS ? (
        <Button
          variant="dark"
          size="md"
          onClick={onNext}
          rightIcon={<ArrowRight className="w-4 h-4" />}
          className="h-12 px-5 rounded-xl flex-1 sm:flex-none max-w-xs"
        >
          {nextDef
            ? tr(`Next: ${nextDef.short}`, `পরবর্তী: ${stepShort(nextDef.num, nextDef.short)}`)
            : tr('Next Step', 'পরবর্তী ধাপ')}
        </Button>
      ) : (
        <Button
          variant="primary"
          size="md"
          onClick={onFinish}
          leftIcon={<ShoppingBag className="w-4 h-4" />}
          className="h-12 px-5 rounded-xl flex-1 sm:flex-none max-w-xs"
        >
          {tr('Finish & Add to Bag', 'সম্পন্ন করে ব্যাগে যোগ করুন')}
        </Button>
      )}
    </div>
  );
});

export const BoxFullModal = memo(function BoxFullModal({
  alert,
  upgradeOptions,
  onDismiss,
  onSwitchBox,
  onViewAllBoxes,
  onReviewItems,
}: {
  alert: BoxFullAlert | null;
  upgradeOptions: BoxUpgradeOption[];
  onDismiss: () => void;
  onSwitchBox: (box: GiftBoxItem) => void;
  onViewAllBoxes: () => void;
  onReviewItems?: () => void;
}) {
  const { tr, num } = useLanguage();
  const title =
    alert?.reason === 'weight-exceeded'
      ? tr('Weight Limit Reached', 'ওজন সীমা পূর্ণ হয়েছে')
      : alert?.reason === 'incompatible-box' || alert?.reason === 'dimension-exceeded'
      ? tr('Item Needs a Larger Box', 'এই পণ্যটির জন্য বড় বক্স প্রয়োজন')
      : tr('Your Gift Box Is Full', 'আপনার গিফট বক্স পূর্ণ হয়ে গেছে');

  const subtitle =
    alert?.reason === 'weight-exceeded' && alert.requiredWeightGrams !== undefined && alert.availableWeightGrams !== undefined
      ? tr(
          `Needs ${formatWeight(alert.requiredWeightGrams)} · ${formatWeight(alert.availableWeightGrams)} left`,
          `প্রয়োজন ${formatWeight(alert.requiredWeightGrams)} · বাকি ${formatWeight(alert.availableWeightGrams)}`
        )
      : alert?.reason === 'capacity-exceeded' && alert.requiredUnits !== undefined && alert.availableUnits !== undefined
      ? tr(
          `Needs ${alert.requiredUnits} unit${alert.requiredUnits === 1 ? '' : 's'} · ${alert.availableUnits} left (${alert.currentCount}/${alert.maxItems})`,
          `প্রয়োজন ${num(alert.requiredUnits)} ইউনিট · বাকি ${num(alert.availableUnits)} (${num(alert.currentCount)}/${num(alert.maxItems)})`
        )
      : alert?.productName
      ? `${alert.productName}${alert.variantLabel ? ` (${alert.variantLabel})` : ''}`
      : alert
      ? tr(
          `${alert.currentCount} / ${alert.maxItems} units used`,
          `${num(alert.currentCount)} / ${num(alert.maxItems)} ইউনিট ব্যবহৃত`
        )
      : '';

  return (
    <AnimatePresence>
      {alert && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onDismiss}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="box-full-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-white rounded-2xl border border-[#E7DDD5] shadow-2xl"
          >
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#FDF1F2] text-[#A63D49] flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 id="box-full-title" className="font-display text-lg font-semibold text-[#231F20]">
                      {title}
                    </h2>
                    <p className="text-xs text-[#6F6561] tabular-nums truncate">{subtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label={tr('Close', 'বন্ধ করুন')}
                  className="p-1.5 rounded-lg text-[#6F6561] hover:bg-[#F4EDE7] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="mt-3 text-sm text-[#5A514D] leading-relaxed">{alert.message}</p>

              {upgradeOptions.length > 0 ? (
                <div className="mt-4 space-y-2 max-h-64 overflow-y-auto pr-1">
                  <p className="text-[0.6875rem] font-semibold text-[#6F6561] uppercase tracking-wide">
                    {tr('Upgrade to a Larger Box', 'বড় বক্সে আপগ্রেড করুন')}
                  </p>
                  {upgradeOptions.map((opt) => (
                    <button
                      key={opt.box.id}
                      type="button"
                      onClick={() => onSwitchBox(opt.box)}
                      className="w-full flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 p-2.5 rounded-xl border border-[#E7DDD5] hover:border-[#B86B77] hover:bg-[#FCF7F7] transition-all text-left cursor-pointer"
                    >
                      <img
                        src={opt.box.image}
                        alt={opt.box.name}
                        className="w-12 h-12 rounded-lg object-cover border border-[#EFE7DF] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-semibold text-[#231F20] truncate">{opt.box.name}</p>
                          {opt.wouldFitPending && opt.allItemsCompatible && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E9F2EE] text-[#1F5C41] text-[0.625rem] font-semibold">
                              {tr('Fits All', 'সব ধরবে')}
                            </span>
                          )}
                        </div>
                        <p className="text-[0.6875rem] text-[#6F6561] truncate tabular-nums">
                          {formatDimsCm(opt.specs.internalDimensions)} · {num(opt.specs.maxCapacityUnits)} {tr('units', 'ইউনিট')} · {num(opt.specs.maxWeightKg)} kg
                        </p>
                      </div>
                      <span className="w-full sm:w-auto text-center px-3 py-1.5 rounded-lg bg-[#231F20] text-white text-xs font-semibold tabular-nums whitespace-nowrap shrink-0">
                        {opt.additionalPrice > 0 ? (
                          <>
                            +<PriceText amount={opt.additionalPrice} size="xs" className="text-white" />
                          </>
                        ) : (
                          tr('Switch', 'বদলান')
                        )}
                      </span>
                    </button>
                  ))}
                  <p className="text-[0.6875rem] text-[#7D726E] pt-0.5">
                    {tr(
                      'All your selected gifts, wrapping paper, ribbon, bow, and message card will be preserved.',
                      'আপনার নির্বাচিত সব উপহার, র‍্যাপিং পেপার, রিবন, বো ও মেসেজ কার্ড অক্ষুণ্ণ থাকবে।'
                    )}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#7D726E] bg-[#FAF6F2] rounded-xl p-3 border border-[#E7DDD5]">
                  {tr(
                    'You already have our largest gift box selected. Remove an item or reduce quantities to free up space.',
                    'আপনি ইতিমধ্যে আমাদের সবচেয়ে বড় বক্সটি নির্বাচন করেছেন। জায়গা ফাঁকা করতে একটি পণ্য বাদ দিন বা পরিমাণ কমান।'
                  )}
                </p>
              )}

              <div className="mt-5 flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2">
                {onReviewItems && (
                  <Button variant="outline" size="sm" onClick={onReviewItems} className="w-full sm:w-auto">
                    {tr('Review & Remove Items', 'পণ্য দেখুন ও বাদ দিন')}
                  </Button>
                )}
                {upgradeOptions.length > 0 && (
                  <Button variant="soft" size="sm" onClick={onViewAllBoxes} className="w-full sm:w-auto">
                    {tr('View All Boxes', 'সব বক্স দেখুন')}
                  </Button>
                )}
                <Button variant="primary" size="sm" onClick={onDismiss} className="w-full sm:w-auto">
                  {upgradeOptions.length > 0
                    ? tr('Keep Current', 'বর্তমানটাই রাখুন')
                    : tr('Got it', 'বুঝেছি')}
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});
