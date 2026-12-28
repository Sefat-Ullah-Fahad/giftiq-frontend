'use client';

import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  CreditCard,
  Gift,
  Mail,
  MapPin,
  Package,
  Phone,
  Ribbon,
  StickyNote,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import type { CartEntry, CatalogSnapshot, Order, OrderStatus } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { formatFullDeliveryAddress } from '@/lib/bdLocations';
import { findProductAndVariant, formatBDT, formatDate } from '@/lib/format';
import { isValidImageUrl } from '@/lib/safeUrl';
import { sanitizeTelHref } from '@/lib/safeUrl';

const TRACKING_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing Gift',
  'Packaging',
  'Shipped',
  'Delivered',
];

function getStatusTone(status: OrderStatus, isAdmin: boolean) {
  if (status === 'Pending') {
    return isAdmin
      ? 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
      : 'bg-[#FFF4E5] text-[#9A5B13] border-[#F0D9B5]';
  }
  if (status === 'Cancelled') {
    return 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]';
  }
  if (status === 'Delivered') {
    return 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]';
  }
  return isAdmin
    ? 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]'
    : 'bg-[#EEF5F0] text-[#2B5B3B] border-[#CFE1D4]';
}

function getPaymentLabel(method: Order['paymentMethod'], tr: (en: string, bn: string) => string) {
  switch (method) {
    case 'cod':
      return tr('Cash on Delivery', 'ক্যাশ অন ডেলিভারি');
    case 'bkash':
      return tr('bKash', 'বিকাশ');
    case 'nagad':
      return tr('Nagad', 'নগদ');
    case 'online':
      return tr('Online Payment', 'অনলাইন পেমেন্ট');
    default:
      return String(method).toUpperCase();
  }
}

function ItemThumb({ src, alt, fallbackIcon }: { src?: string; alt: string; fallbackIcon: React.ReactNode }) {
  const [failed, setFailed] = useState(false);
  const cleanSrc = src && isValidImageUrl(src) ? src.trim() : '';

  if (!cleanSrc || failed) {
    return (
      <span className="w-11 h-11 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0 text-[#64748B]">
        {fallbackIcon}
      </span>
    );
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-11 h-11 rounded-lg object-cover border border-[#E2E8F0] shrink-0 bg-[#F8FAFC]"
    />
  );
}

interface OrderDetailCardProps {
  order: Order;
  catalog: CatalogSnapshot;
  variant?: 'storefront' | 'admin';
  headerActions?: React.ReactNode;
  footerSlot?: React.ReactNode;
}

export function OrderDetailCard({
  order,
  catalog,
  variant = 'storefront',
  headerActions,
  footerSlot,
}: OrderDetailCardProps) {
  const { tr, num, statusLabel } = useLanguage();
  const [copied, setCopied] = useState(false);

  const isAdmin = variant === 'admin';
  const surface = isAdmin ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#FAF6F2] border-[#E7DDD5]';
  const divider = isAdmin ? 'border-[#E2E8F0]' : 'border-[#E7DDD5]';
  const heading = isAdmin ? 'text-[#0F172A]' : 'text-[#231F20]';
  const muted = isAdmin ? 'text-[#64748B]' : 'text-[#6F6561]';
  const body = isAdmin ? 'text-[#334155]' : 'text-[#4A413D]';
  const accentText = isAdmin ? 'text-[#0F172A]' : 'text-[#B86B77]';

  const currentStepIdx = TRACKING_STEPS.indexOf(order.status);
  const fullAddress = formatFullDeliveryAddress(order.delivery);
  const totalUnitQty = order.items.reduce((sum, it) => sum + it.quantity, 0);

  const handleCopyOrderNo = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors inside restricted frames
    }
  };

  const renderItem = (item: CartEntry) => {
    const lineTotal = item.unitPrice * item.quantity;

    // Single Product
    if (item.type === 'single-product') {
      const found =
        item.productId && item.variantId
          ? findProductAndVariant(catalog.products, item.productId, item.variantId)
          : { product: undefined, variant: undefined };

      return (
        <div
          key={item.id}
          className={`p-3 rounded-xl border ${surface} flex items-start justify-between gap-3`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <ItemThumb
              src={found.product?.image}
              alt={found.product?.name || item.title}
              fallbackIcon={<Package className="w-4 h-4" />}
            />
            <div className="min-w-0 space-y-0.5">
              <p className={`text-xs sm:text-sm font-semibold ${heading} break-words`}>
                {item.title}
              </p>
              <p className={`text-[0.6875rem] sm:text-xs ${muted}`}>
                {tr('Single Gift', 'আলাদা গিফট')}
                {found.variant?.label ? ` · ${found.variant.label}` : ''}
                {found.product?.company || found.product?.brand
                  ? ` · ${found.product?.company || found.product?.brand}`
                  : ''}
              </p>
              <p className={`text-[0.6875rem] sm:text-xs ${muted} tabular-nums`}>
                {num(item.quantity)} × {formatBDT(item.unitPrice)}
              </p>
            </div>
          </div>
          <p className={`text-xs sm:text-sm font-semibold tabular-nums shrink-0 ${heading}`}>
            {formatBDT(lineTotal)}
          </p>
        </div>
      );
    }

    // Ready-Made Box
    if (item.type === 'ready-made') {
      const rm = catalog.readyMadeBoxes.find((b) => b.id === item.readyMadeId);
      const box = rm ? catalog.boxes.find((b) => b.id === rm.boxId) : undefined;
      const paper = rm ? catalog.wrappingPapers.find((w) => w.id === rm.wrappingPaperId) : undefined;
      const ribbonType = rm ? catalog.ribbonTypes.find((r) => r.id === rm.ribbonTypeId) : undefined;
      const ribbonColor = rm ? catalog.ribbonColors.find((c) => c.id === rm.ribbonColorId) : undefined;
      const bow = rm ? catalog.bowStyles.find((b) => b.id === rm.bowStyleId) : undefined;

      return (
        <div key={item.id} className={`p-3 rounded-xl border ${surface} space-y-2.5`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <ItemThumb
                src={rm?.image || box?.image}
                alt={item.title}
                fallbackIcon={<Gift className="w-4 h-4" />}
              />
              <div className="min-w-0 space-y-0.5">
                <p className={`text-xs sm:text-sm font-semibold ${heading} break-words`}>
                  {item.title}
                </p>
                <p className={`text-[0.6875rem] sm:text-xs ${muted}`}>
                  {tr('Ready-Made Gift Box', 'রেডি-মেড গিফট বক্স')}
                  {rm?.occasion ? ` · ${rm.occasion}` : ''}
                </p>
                <p className={`text-[0.6875rem] sm:text-xs ${muted} tabular-nums`}>
                  {num(item.quantity)} × {formatBDT(item.unitPrice)}
                </p>
              </div>
            </div>
            <p className={`text-xs sm:text-sm font-semibold tabular-nums shrink-0 ${heading}`}>
              {formatBDT(lineTotal)}
            </p>
          </div>

          {rm && (
            <div className={`pt-2 border-t ${divider} space-y-1.5 text-xs ${body}`}>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {box && (
                  <span>
                    <span className={muted}>{tr('Box:', 'বক্স:')}</span> {box.colorName} ({box.shortDimensions} in)
                  </span>
                )}
                {paper && (
                  <span>
                    <span className={muted}>{tr('Wrap:', 'র‍্যাপ:')}</span> {paper.name}
                  </span>
                )}
                {(ribbonType || ribbonColor) && (
                  <span>
                    <span className={muted}>{tr('Ribbon:', 'রিবন:')}</span>{' '}
                    {[ribbonColor?.name, ribbonType?.name].filter(Boolean).join(' ')}
                  </span>
                )}
                {bow && (
                  <span>
                    <span className={muted}>{tr('Bow:', 'বো:')}</span> {bow.name}
                  </span>
                )}
              </div>

              {rm.items.length > 0 && (
                <div className="pt-1 space-y-0.5">
                  <p className={`text-[0.6875rem] font-semibold ${muted}`}>
                    {tr("What's inside:", 'ভেতরে যা আছে:')}
                  </p>
                  {rm.items.map((sp, i) => {
                    const { product, variant: v } = findProductAndVariant(
                      catalog.products,
                      sp.productId,
                      sp.variantId
                    );
                    if (!product) return null;
                    return (
                      <p key={`${sp.productId}-${sp.variantId}-${i}`} className="text-xs leading-snug">
                        • {num(sp.quantity)}× {product.name}
                        {v?.label ? <span className={muted}> ({v.label})</span> : null}
                      </p>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    // Custom Gift Box
    const cfg = item.giftConfig;
    const box = cfg?.boxId ? catalog.boxes.find((b) => b.id === cfg.boxId) : undefined;
    const paper = cfg?.wrappingPaperId
      ? catalog.wrappingPapers.find((w) => w.id === cfg.wrappingPaperId)
      : undefined;
    const ribbonType = cfg?.ribbonTypeId
      ? catalog.ribbonTypes.find((r) => r.id === cfg.ribbonTypeId)
      : undefined;
    const ribbonColor = cfg?.ribbonColorId
      ? catalog.ribbonColors.find((c) => c.id === cfg.ribbonColorId)
      : undefined;
    const bow = cfg?.bowStyleId ? catalog.bowStyles.find((b) => b.id === cfg.bowStyleId) : undefined;
    const cardDesign = cfg?.messageCard?.designId
      ? catalog.cardDesigns.find((c) => c.id === cfg.messageCard.designId)
      : undefined;

    return (
      <div key={item.id} className={`p-3 rounded-xl border ${surface} space-y-2.5`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <ItemThumb
              src={box?.image}
              alt={box?.colorName || item.title}
              fallbackIcon={<Gift className="w-4 h-4" />}
            />
            <div className="min-w-0 space-y-0.5">
              <p className={`text-xs sm:text-sm font-semibold ${heading} break-words`}>
                {item.title}
              </p>
              <p className={`text-[0.6875rem] sm:text-xs ${muted}`}>
                {tr('Custom Gift Box', 'কাস্টম গিফট বক্স')}
                {cfg ? ` · ${num(cfg.selectedProducts.length)} ${tr('gifts', 'টি গিফট')}` : ''}
              </p>
              <p className={`text-[0.6875rem] sm:text-xs ${muted} tabular-nums`}>
                {num(item.quantity)} × {formatBDT(item.unitPrice)}
              </p>
            </div>
          </div>
          <p className={`text-xs sm:text-sm font-semibold tabular-nums shrink-0 ${heading}`}>
            {formatBDT(lineTotal)}
          </p>
        </div>

        {cfg && (
          <div className={`pt-2 border-t ${divider} space-y-2 text-xs ${body}`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
              <p>
                <span className={muted}>{tr('Box:', 'বক্স:')}</span>{' '}
                {box ? `${box.colorName} (${box.dimensions})` : tr('Standard', 'স্ট্যান্ডার্ড')}
              </p>
              <p>
                <span className={muted}>{tr('Wrapping Paper:', 'র‍্যাপিং পেপার:')}</span>{' '}
                {paper?.name || tr('None', 'নেই')}
              </p>
              <p className="flex items-center gap-1.5 flex-wrap">
                <Ribbon className="w-3 h-3 shrink-0 opacity-70" />
                <span className={muted}>{tr('Ribbon:', 'রিবন:')}</span>{' '}
                {ribbonColor && (
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: ribbonColor.hex }}
                    aria-hidden="true"
                  />
                )}
                <span>
                  {[ribbonColor?.name, ribbonType?.name].filter(Boolean).join(' · ') ||
                    tr('None', 'নেই')}
                </span>
              </p>
              <p>
                <span className={muted}>{tr('Bow Style:', 'বো স্টাইল:')}</span>{' '}
                {bow?.name || tr('None', 'নেই')}
              </p>
            </div>

            {cfg.selectedProducts.length > 0 && (
              <div className="space-y-0.5">
                <p className={`text-[0.6875rem] font-semibold ${muted}`}>
                  {tr('Gifts inside:', 'বক্সের ভেতরে:')}
                </p>
                <div className="space-y-0.5 pl-0.5">
                  {cfg.selectedProducts.map((sp, i) => {
                    const { product, variant: v } = findProductAndVariant(
                      catalog.products,
                      sp.productId,
                      sp.variantId
                    );
                    if (!product) return null;
                    return (
                      <p key={`${sp.productId}-${sp.variantId}-${i}`} className="leading-snug">
                        • {num(sp.quantity)}× <span className="font-medium">{product.name}</span>
                        {v?.label ? <span className={muted}> ({v.label})</span> : null}
                      </p>
                    );
                  })}
                </div>
              </div>
            )}

            {cfg.packagingExtras && cfg.packagingExtras.length > 0 && (
              <div className="space-y-0.5">
                <p className={`text-[0.6875rem] font-semibold ${muted}`}>
                  {tr('Packaging extras:', 'অতিরিক্ত প্যাকেজিং:')}
                </p>
                {cfg.packagingExtras.map((sp, i) => {
                  const { product, variant: v } = findProductAndVariant(
                    catalog.products,
                    sp.productId,
                    sp.variantId
                  );
                  if (!product) return null;
                  return (
                    <p key={`ext-${sp.productId}-${sp.variantId}-${i}`} className="leading-snug">
                      • {num(sp.quantity)}× {product.name}
                      {v?.label ? <span className={muted}> ({v.label})</span> : null}
                    </p>
                  );
                })}
              </div>
            )}

            {(cfg.messageCard?.message || cfg.messageCard?.toName || cfg.messageCard?.fromName) && (
              <div className={`p-2.5 rounded-lg bg-white border ${divider} space-y-1`}>
                <p className={`text-[0.6875rem] font-semibold ${muted} flex items-center gap-1`}>
                  <Mail className="w-3 h-3" />
                  <span>
                    {tr('Message Card', 'মেসেজ কার্ড')}
                    {cardDesign ? ` · ${cardDesign.name}` : ''}
                  </span>
                </p>
                {cfg.messageCard.toName && (
                  <p className="text-xs">
                    <span className={muted}>{tr('To:', 'প্রাপক:')}</span> {cfg.messageCard.toName}
                  </p>
                )}
                {cfg.messageCard.message && (
                  <p className={`text-xs italic ${heading} leading-relaxed whitespace-pre-line`}>
                    &ldquo;{cfg.messageCard.message}&rdquo;
                  </p>
                )}
                {cfg.messageCard.fromName && (
                  <p className="text-xs">
                    <span className={muted}>{tr('From:', 'প্রেরক:')}</span>{' '}
                    {cfg.messageCard.fromName}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className={`pb-3 border-b ${divider} flex flex-wrap items-start justify-between gap-2.5`}>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-mono text-sm sm:text-base font-bold ${heading}`}>
              {order.orderNumber}
            </span>
            <button
              type="button"
              onClick={handleCopyOrderNo}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[0.6875rem] font-medium border ${divider} bg-white ${muted} hover:${heading} cursor-pointer transition-colors`}
              aria-label={tr('Copy order number', 'অর্ডার নম্বর কপি করুন')}
            >
              {copied ? <Check className="w-3 h-3 text-[#166534]" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? tr('Copied', 'কপি হয়েছে') : tr('Copy', 'কপি')}</span>
            </button>
            <span
              className={`text-[0.6875rem] font-semibold px-2.5 py-0.5 rounded-md border ${getStatusTone(
                order.status,
                isAdmin
              )}`}
            >
              {statusLabel(order.status)}
            </span>
          </div>

          <p className={`text-xs ${muted} flex flex-wrap items-center gap-x-2 gap-y-0.5`}>
            <span>{tr('Ordered on:', 'অর্ডারের তারিখ:')} {formatDate(order.createdAt)}</span>
            <span>·</span>
            <span className="tabular-nums">
              {num(totalUnitQty)} {tr(totalUnitQty === 1 ? 'item' : 'items', 'টি আইটেম')}
            </span>
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className={`text-[0.6875rem] ${muted}`}>{tr('Total', 'মোট')}</p>
          <p className={`text-base sm:text-lg font-bold tabular-nums ${heading}`}>
            {formatBDT(order.grandTotal)}
          </p>
        </div>
      </div>

      {/* Optional Admin Action Slot (e.g. Confirm Order button) */}
      {headerActions}

      {/* Status Progress Stepper */}
      {order.status === 'Cancelled' ? (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            {tr(
              'This order has been cancelled.',
              'এই অর্ডারটি বাতিল করা হয়েছে।'
            )}
          </span>
        </div>
      ) : (
        <div className={`p-3 rounded-xl border ${surface} space-y-2`}>
          <p className={`text-[0.6875rem] font-semibold ${muted} flex items-center gap-1.5`}>
            <Truck className="w-3.5 h-3.5" />
            <span>{tr('Order Progress', 'অর্ডারের অগ্রগতি')}</span>
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {TRACKING_STEPS.map((st, idx) => {
              const reached = idx <= currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <div key={st} className="min-w-0 space-y-1">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      reached
                        ? isAdmin
                          ? 'bg-[#0F172A]'
                          : 'bg-[#B86B77]'
                        : isAdmin
                        ? 'bg-[#E2E8F0]'
                        : 'bg-[#E7DDD5]'
                    }`}
                  />
                  <p
                    className={`text-[0.625rem] leading-tight truncate ${
                      isCurrent
                        ? `font-semibold ${heading}`
                        : reached
                        ? `font-medium ${body}`
                        : muted
                    }`}
                    title={statusLabel(st)}
                  >
                    {statusLabel(st)}
                  </p>
                </div>
              );
            })}
          </div>
          {order.status === 'Pending' && (
            <p className="flex items-start gap-1.5 text-[0.6875rem] text-[#7D4B12] pt-1">
              <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                {tr(
                  isAdmin
                    ? 'Waiting for confirmation.'
                    : 'Waiting for confirmation. You can cancel this order while it is Pending.',
                  isAdmin
                    ? 'নিশ্চিত হওয়ার অপেক্ষায়।'
                    : 'নিশ্চিত হওয়ার অপেক্ষায়। “অপেক্ষায় আছে” অবস্থায় থাকা পর্যন্ত অর্ডারটি বাতিল করতে পারবেন।'
                )}
              </span>
            </p>
          )}
        </div>
      )}

      {/* Items Section */}
      <section className="space-y-2">
        <h3 className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>
          {tr('Items in this order', 'অর্ডারের আইটেম')} ({num(order.items.length)})
        </h3>
        <div className="space-y-2">{order.items.map(renderItem)}</div>
      </section>

      {/* Delivery & People Info */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className={`p-3 rounded-xl border ${surface} space-y-1.5 text-xs`}>
          <p className={`text-[0.6875rem] font-semibold uppercase tracking-wide ${muted} flex items-center gap-1`}>
            <MapPin className="w-3.5 h-3.5" />
            <span>{tr('Recipient & Delivery', 'প্রাপক ও ডেলিভারি')}</span>
          </p>
          <p className={`text-sm font-semibold ${heading}`}>{order.delivery.recipientName}</p>
          <a
            href={sanitizeTelHref(order.delivery.recipientPhone)}
            className={`inline-flex items-center gap-1.5 font-medium ${accentText} hover:underline tabular-nums`}
          >
            <Phone className="w-3 h-3" />
            <span>{order.delivery.recipientPhone}</span>
          </a>
          <p className={`${body} leading-relaxed break-words`}>{fullAddress}</p>
          <p className={muted}>
            {order.delivery.zone === 'inside-dhaka'
              ? tr('Inside Dhaka', 'ঢাকার ভেতরে')
              : tr('Outside Dhaka', 'ঢাকার বাইরে')}
            {order.delivery.postalCode
              ? ` · ${tr('Postal code', 'পোস্ট কোড')}: ${order.delivery.postalCode}`
              : ''}
          </p>
          {order.delivery.deliveryDate && (
            <p className={`flex items-center gap-1.5 ${body} pt-0.5 tabular-nums`}>
              <Calendar className="w-3 h-3 shrink-0 opacity-75" />
              <span>
                {tr('Preferred date:', 'পছন্দের তারিখ:')} {order.delivery.deliveryDate}
              </span>
            </p>
          )}
        </div>

        <div className={`p-3 rounded-xl border ${surface} space-y-2 text-xs`}>
          <div className="space-y-1">
            <p className={`text-[0.6875rem] font-semibold uppercase tracking-wide ${muted} flex items-center gap-1`}>
              <User className="w-3.5 h-3.5" />
              <span>{tr('Sender (ordered by)', 'প্রেরক (যিনি অর্ডার করেছেন)')}</span>
            </p>
            <p className={`text-sm font-semibold ${heading}`}>{order.delivery.senderName}</p>
            <a
              href={sanitizeTelHref(order.delivery.senderPhone)}
              className={`inline-flex items-center gap-1.5 font-medium ${accentText} hover:underline tabular-nums`}
            >
              <Phone className="w-3 h-3" />
              <span>{order.delivery.senderPhone}</span>
            </a>
          </div>

          {order.delivery.instructions && (
            <div className={`pt-2 border-t ${divider} space-y-0.5`}>
              <p className={`text-[0.6875rem] font-semibold ${muted} flex items-center gap-1`}>
                <StickyNote className="w-3 h-3" />
                <span>{tr('Delivery Note', 'ডেলিভারি নোট')}</span>
              </p>
              <p className={`${body} leading-relaxed break-words`}>
                {order.delivery.instructions}
              </p>
            </div>
          )}

          {order.notes && (
            <div className={`pt-2 border-t ${divider} space-y-0.5`}>
              <p className={`text-[0.6875rem] font-semibold ${muted}`}>
                {tr('Order Note', 'অর্ডার নোট')}
              </p>
              <p className={`${body} leading-relaxed break-words`}>{order.notes}</p>
            </div>
          )}
        </div>
      </section>

      {/* Payment & Price Summary */}
      <section className={`p-3.5 rounded-xl border ${surface} space-y-2 text-xs sm:text-sm`}>
        <div className={`pb-2 border-b ${divider} flex flex-wrap items-center justify-between gap-2`}>
          <p className={`text-xs font-semibold uppercase tracking-wide ${muted} flex items-center gap-1.5`}>
            <CreditCard className="w-3.5 h-3.5" />
            <span>{tr('Payment & Summary', 'পেমেন্ট ও হিসাব')}</span>
          </p>
          <span className={`text-xs font-semibold ${heading}`}>
            {getPaymentLabel(order.paymentMethod, tr)}
            {order.paymentReference ? (
              <span className={`font-mono font-normal ${muted}`}> · {tr('Ref', 'রেফারেন্স')}: {order.paymentReference}</span>
            ) : null}
          </span>
        </div>

        <dl className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <dt className={muted}>{tr('Subtotal', 'সাবটোটাল')}</dt>
            <dd className={`tabular-nums font-medium ${body}`}>{formatBDT(order.subtotal)}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className={muted}>
              {tr('Delivery Charge', 'ডেলিভারি চার্জ')} (
              {order.delivery.zone === 'inside-dhaka'
                ? tr('Inside Dhaka', 'ঢাকার ভেতরে')
                : tr('Outside Dhaka', 'ঢাকার বাইরে')}
              )
            </dt>
            <dd className={`tabular-nums font-medium ${body}`}>
              {order.deliveryCharge === 0 ? tr('Free', 'ফ্রি') : formatBDT(order.deliveryCharge)}
            </dd>
          </div>
          {order.discount > 0 && (
            <div className="flex items-center justify-between gap-2 text-[#166534]">
              <dt>
                {tr('Discount', 'ছাড়')}
                {order.couponCode ? ` (${order.couponCode})` : ''}
              </dt>
              <dd className="tabular-nums font-semibold">-{formatBDT(order.discount)}</dd>
            </div>
          )}
          <div className={`pt-2 mt-1 border-t ${divider} flex items-center justify-between gap-2`}>
            <dt className={`font-semibold ${heading}`}>{tr('Total', 'মোট')}</dt>
            <dd className={`text-base font-bold tabular-nums ${heading}`}>
              {formatBDT(order.grandTotal)}
            </dd>
          </div>
        </dl>
      </section>

      {footerSlot}
    </div>
  );
}
