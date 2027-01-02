'use client';

import React, { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Candy,
  Check,
  Gem,
  Gift,
  Mail,
  Package,
  Ribbon,
  Scroll,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { BoxFullAlert } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatDimsCm, formatWeight, type BoxUpgradeOption } from '@/lib/capacityEngine';
import type { GiftBoxItem } from '@/types';
import type { BuilderStepDef } from '@/lib/builderSteps';
import { Button, HorizontalScrollRow, PriceText } from '@/components/ui';
import { optimizedImage } from '@/lib/imageUrl';

export type { BuilderStepDef } from '@/lib/builderSteps';

/** A small picture for each builder step; product steps get one that suits their category name. */
function stepIcon(st: BuilderStepDef): LucideIcon {
  if (st.kind === 'box') return Package;
  if (st.kind === 'wrap') return Scroll;
  if (st.kind === 'ribbon') return Ribbon;
  if (st.kind === 'card') return Mail;
  const key = `${st.category || ''} ${st.label}`.toLowerCase();
  if (/choc|sweet|candy|cake|snack/.test(key)) return Candy;
  if (/jewel|ring|earring|necklace|gem/.test(key)) return Gem;
  if (/men|fashion|cloth|shirt|wear|watch/.test(key)) return Shirt;
  return ShoppingBasket;
}

export const BuilderStepRail = memo(function BuilderStepRail({
  steps,
  activeStep,
  hasBox,
  isCompleted,
  onGoStep,
  specialStep,
  specialDone,
}: {
  steps: BuilderStepDef[];
  activeStep: number;
  hasBox: boolean;
  isCompleted: (num: number) => boolean;
  onGoStep: (num: number) => void;
  /** Step number of the message card, when that step is on: shows the "Make it special" nudge. */
  specialStep?: number;
  specialDone?: boolean;
}) {
  const { tr, num } = useLanguage();
  return (
    <>
      {/* Mobile horizontal step strip */}
      <div className="lg:hidden min-w-0 w-full -mt-1 mb-1">
        <HorizontalScrollRow activeKey={activeStep} ariaLabel={tr('Gift box builder steps', 'গিফট বক্স সাজানোর ধাপ')}>
          {steps.map((st) => {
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
                <span>{st.short}</span>
              </button>
            );
          })}
        </HorizontalScrollRow>
      </div>

      {/* Desktop vertical stepper */}
      <aside className="hidden lg:flex lg:col-span-3 xl:col-span-2 sticky top-24 flex-col gap-3">
        <nav
          aria-label={tr('Gift box builder steps', 'গিফট বক্স সাজানোর ধাপ')}
          className="bg-white/85 backdrop-blur-sm border border-[#EBDDD8] rounded-3xl p-2.5 shadow-[0_18px_40px_-30px_rgba(184,107,119,0.55)]"
        >
          <ol className="space-y-0.5">
            {steps.map((st, idx) => {
              const active = st.num === activeStep;
              const done = isCompleted(st.num) && !active;
              const locked = st.num > 1 && !hasBox;
              const isLast = idx === steps.length - 1;
              const Icon = stepIcon(st);
              const status = active
                ? tr('Current step', 'এখনকার ধাপ')
                : done
                ? tr('Done', 'হয়ে গেছে')
                : st.required
                ? tr('Required', 'আবশ্যক')
                : tr('Optional', 'ঐচ্ছিক');
              return (
                <li key={st.num} className="relative">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-[27px] top-[44px] bottom-[-4px] w-0.5 rounded-full ${
                        done ? 'bg-[#DDA7B0]' : 'bg-[#F0E6E1]'
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onGoStep(st.num)}
                    aria-current={active ? 'step' : undefined}
                    className={`relative w-full flex items-center gap-2.5 px-2 py-2 rounded-2xl text-left transition-colors cursor-pointer ${
                      active ? 'bg-[#F7ECEE] ring-1 ring-[#E8CCD1]' : 'hover:bg-[#FBF5F3]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 shrink-0 rounded-full inline-flex items-center justify-center text-xs font-semibold tabular-nums transition-colors ${
                        active
                          ? 'bg-[#B86B77] text-white shadow-[0_6px_14px_-6px_rgba(184,107,119,0.9)]'
                          : done
                          ? 'bg-[#B86B77] text-white'
                          : locked
                          ? 'bg-white border border-[#EDE3DE] text-[#B9AEA8]'
                          : 'bg-white border border-[#E3D3CC] text-[#6F6561]'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" strokeWidth={2.75} /> : num(st.num)}
                    </span>
                    <Icon
                      aria-hidden="true"
                      className={`w-4 h-4 shrink-0 ${active || done ? 'text-[#B86B77]' : locked ? 'text-[#C9BDB7]' : 'text-[#8E817A]'}`}
                    />
                    <span className="min-w-0">
                      <span
                        className={`block text-[0.8125rem] leading-tight line-clamp-2 break-words ${
                          active ? 'font-semibold text-[#231F20]' : locked ? 'text-[#A69B96]' : 'font-medium text-[#3F3835]'
                        }`}
                        title={st.short}
                      >
                        {st.short}
                      </span>
                      <span
                        className={`block text-[0.6875rem] leading-tight mt-0.5 ${
                          active ? 'text-[#9F5561] font-medium' : done ? 'text-[#B86B77]' : st.required ? 'text-[#9F5561]' : 'text-[#A0938D]'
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

        {specialStep && activeStep !== specialStep && !specialDone && (
          <button
            type="button"
            onClick={() => onGoStep(specialStep)}
            disabled={!hasBox}
            className="group text-left rounded-3xl border border-[#EBDDD8] bg-gradient-to-br from-[#FBEFF1] to-white p-3.5 transition-shadow hover:shadow-[0_14px_30px_-22px_rgba(184,107,119,0.7)] disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
          >
            <span className="flex items-start gap-2.5">
              <span className="w-9 h-9 shrink-0 rounded-2xl bg-[#B86B77] text-white inline-flex items-center justify-center">
                <Gift className="w-[1.125rem] h-[1.125rem]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[0.8125rem] font-semibold text-[#231F20] leading-tight">
                  {tr('Make it special', 'আরও বিশেষ করুন')}
                </span>
                <span className="mt-0.5 block text-[0.6875rem] text-[#6F6561] leading-snug">
                  {tr('Add a personal message card.', 'নিজের লেখা একটা মেসেজ কার্ড যোগ করুন।')}
                </span>
                <span className="mt-1.5 inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-[#B86B77] group-hover:gap-1.5 transition-all">
                  {tr('Write a message', 'মেসেজ লিখুন')}
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </span>
              </span>
            </span>
          </button>
        )}
      </aside>
    </>
  );
});

export const BuilderStepNav = memo(function BuilderStepNav({
  steps,
  step,
  onPrev,
  onNext,
  onFinish,
}: {
  steps: BuilderStepDef[];
  step: number;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
}) {
  const { tr, num } = useLanguage();
  const total = steps.length;
  const nextDef = steps.find((s) => s.num === step + 1);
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
        <span className="hidden min-[400px]:inline">{tr('Previous', 'আগের ধাপ')}</span>
        <span className="min-[400px]:hidden">{tr('Back', 'পেছনে')}</span>
      </Button>

      <span className="hidden sm:inline text-xs text-[#8A7E79] tabular-nums">
        {tr(`Step ${step} of ${total}`, `ধাপ ${num(step)} / ${num(total)}`)}
      </span>

      {step < total ? (
        <Button
          variant="dark"
          size="md"
          onClick={onNext}
          rightIcon={<ArrowRight className="w-4 h-4" />}
          className="h-12 px-5 rounded-xl flex-1 sm:flex-none max-w-xs"
        >
          {nextDef
            ? tr(`Next: ${nextDef.short}`, `এরপর: ${nextDef.short}`)
            : tr('Next Step', 'পরের ধাপ')}
        </Button>
      ) : (
        <Button
          variant="primary"
          size="md"
          onClick={onFinish}
          leftIcon={<ShoppingBag className="w-4 h-4" />}
          className="h-12 px-5 rounded-xl flex-1 sm:flex-none max-w-xs"
        >
          {tr('Finish & Add to Bag', 'শেষ করে ব্যাগে যোগ করুন')}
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
      ? tr('Weight Limit Reached', 'ওজনের সীমা পার হয়ে যাচ্ছে')
      : alert?.reason === 'incompatible-box' || alert?.reason === 'dimension-exceeded'
      ? tr('This Item Needs a Bigger Box', 'এটির জন্য বড় বক্স লাগবে')
      : tr('Your Gift Box Is Full', 'বক্সে আর জায়গা নেই');

  const subtitle =
    alert?.reason === 'weight-exceeded' && alert.requiredWeightGrams !== undefined && alert.availableWeightGrams !== undefined
      ? tr(
          `Needs ${formatWeight(alert.requiredWeightGrams)} · ${formatWeight(alert.availableWeightGrams)} left`,
          `লাগবে ${formatWeight(alert.requiredWeightGrams)} · খালি আছে ${formatWeight(alert.availableWeightGrams)}`
        )
      : alert?.reason === 'capacity-exceeded' && alert.requiredUnits !== undefined && alert.availableUnits !== undefined
      ? tr(
          `Needs ${alert.requiredUnits} unit${alert.requiredUnits === 1 ? '' : 's'} · ${alert.availableUnits} left (${alert.currentCount}/${alert.maxItems})`,
          `লাগবে ${num(alert.requiredUnits)} ইউনিট · খালি আছে ${num(alert.availableUnits)} (${num(alert.currentCount)}/${num(alert.maxItems)})`
        )
      : alert?.productName
      ? `${alert.productName}${alert.variantLabel ? ` (${alert.variantLabel})` : ''}`
      : alert
      ? tr(
          `${alert.currentCount} / ${alert.maxItems} units used`,
          `${num(alert.currentCount)} / ${num(alert.maxItems)} ইউনিট ভরা`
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
                    {tr('Switch to a Bigger Box', 'বড় বক্সে বদলে নিন')}
                  </p>
                  {upgradeOptions.map((opt) => (
                    <button
                      key={opt.box.id}
                      type="button"
                      onClick={() => onSwitchBox(opt.box)}
                      className="w-full flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 p-2.5 rounded-xl border border-[#E7DDD5] hover:border-[#B86B77] hover:bg-[#FCF7F7] transition-all text-left cursor-pointer"
                    >
                      <img
                        src={optimizedImage(opt.box.image, 120)}
                        alt={opt.box.name}
                        className="w-12 h-12 rounded-lg object-cover border border-[#EFE7DF] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-semibold text-[#231F20] truncate">{opt.box.name}</p>
                          {opt.wouldFitPending && opt.allItemsCompatible && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E9F2EE] text-[#1F5C41] text-[0.625rem] font-semibold">
                              {tr('Fits Everything', 'সব আঁটবে')}
                            </span>
                          )}
                        </div>
                        <p className="text-[0.6875rem] text-[#6F6561] truncate tabular-nums">
                          {formatDimsCm(opt.specs.internalDimensions)} · {num(opt.specs.maxCapacityUnits)} {tr('units', 'ইউনিট')} · {num(opt.specs.maxWeightKg)} {tr('kg', 'কেজি')}
                        </p>
                      </div>
                      <span className="w-full sm:w-auto text-center px-3 py-1.5 rounded-lg bg-[#231F20] text-white text-xs font-semibold tabular-nums whitespace-nowrap shrink-0">
                        {opt.additionalPrice > 0 ? (
                          <>
                            +<PriceText amount={opt.additionalPrice} size="xs" className="text-white" />
                          </>
                        ) : (
                          tr('Switch', 'বদলে নিন')
                        )}
                      </span>
                    </button>
                  ))}
                  <p className="text-[0.6875rem] text-[#7D726E] pt-0.5">
                    {tr(
                      'Your gifts, wrapping paper, ribbon, bow and message card stay as they are.',
                      'আপনার বাছাই করা উপহার, র‍্যাপিং পেপার, রিবন, বো ও মেসেজ কার্ড যেমন আছে তেমনই থাকবে।'
                    )}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#7D726E] bg-[#FAF6F2] rounded-xl p-3 border border-[#E7DDD5]">
                  {tr(
                    'No bigger box is available right now. Remove an item or lower a quantity to make room.',
                    'এখন এর চেয়ে বড় কোনো বক্স নেই। জায়গা করতে কোনো জিনিস সরিয়ে দিন বা পরিমাণ কমান।'
                  )}
                </p>
              )}

              <div className="mt-5 flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2">
                {onReviewItems && (
                  <Button variant="outline" size="sm" onClick={onReviewItems} className="w-full sm:w-auto">
                    {tr('Review & Remove Items', 'জিনিসগুলো দেখে সরান')}
                  </Button>
                )}
                {upgradeOptions.length > 0 && (
                  <Button variant="soft" size="sm" onClick={onViewAllBoxes} className="w-full sm:w-auto">
                    {tr('View All Boxes', 'সব বক্স দেখুন')}
                  </Button>
                )}
                <Button variant="primary" size="sm" onClick={onDismiss} className="w-full sm:w-auto">
                  {upgradeOptions.length > 0
                    ? tr('Keep This Box', 'এই বক্সই রাখুন')
                    : tr('Got it', 'ঠিক আছে')}
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});
