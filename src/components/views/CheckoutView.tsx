'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Gift,
  MapPin,
  ShieldAlert,
  ShoppingBag,
  Truck,
  User,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { api } from '@/lib/api';
import { formatFullDeliveryAddress, isInsideDhakaCityCorp } from '@/lib/bdLocations';
import { isValidBdMobile, toBdMobileInput } from '@/lib/phone';
import { AuthPanel } from '@/components/auth/AuthPanel';
import { BangladeshLocationSelector } from '@/components/checkout/BangladeshLocationSelector';
import { BrandBackdrop } from '@/components/BrandBackdrop';
import type { CartEntry, DeliveryInfo, Order } from '@/types';
import { trackEcommerce, type AnalyticsItem } from '@/lib/analytics';
import { Button, CatalogPending, Input, PageLoader, PriceText, Textarea } from '@/components/ui';

type CheckoutStep = 1 | 2 | 3;
type OrderType = 'myself' | 'gift';

const CHECKOUT_STEPS: { id: CheckoutStep; label: string; shortLabel: string }[] = [
  { id: 1, label: 'Order Type', shortLabel: 'Type' },
  { id: 2, label: 'Delivery Details', shortLabel: 'Delivery' },
  { id: 3, label: 'Payment', shortLabel: 'Payment' },
];

export function CheckoutView() {
  const {
    catalog,
    cart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    user,
    authReady,
    clearCart,
    setLastOrderNumber,
    navigate,
    notify,
    refreshCatalog,
  } = useStore();
  const { tr, num, price, lang } = useLanguage();

  const [orderType, setOrderType] = useState<OrderType | null>(null);
  const [step, setStep] = useState<CheckoutStep>(1);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [showMobileSummary, setShowMobileSummary] = useState(false);
  const formTopRef = useRef<HTMLDivElement>(null);

  const isGiftOrder = orderType === 'gift';

  const [delivery, setDelivery] = useState<DeliveryInfo>({
    senderName: user?.name || '',
    senderPhone: toBdMobileInput(user?.phone || ''),
    recipientName: user?.name || '',
    recipientPhone: toBdMobileInput(user?.phone || ''),
    recipientAddress: '',
    division: '',
    district: '',
    areaType: undefined,
    cityCorporation: '',
    thana: '',
    union: '',
    ward: '',
    area: '',
    postalCode: '',
    deliveryDate: '',
    instructions: '',
    zone: 'inside-dhaka',
  });
  // Inside / outside Dhaka follows the address itself; the customer cannot pick it.
  const detectedZone: DeliveryInfo['zone'] | null = (() => {
    const district = delivery.district.trim().toLowerCase();
    if (!district) return null;
    if (district !== 'dhaka' && district !== 'dhaka city') return 'outside-dhaka';
    if (delivery.areaType === 'city-corporation' && delivery.cityCorporation) {
      return isInsideDhakaCityCorp(delivery.cityCorporation, delivery.district) ? 'inside-dhaka' : 'outside-dhaka';
    }
    if (delivery.areaType === 'upazila' && delivery.thana) return 'outside-dhaka';
    return null;
  })();
  const zoneSelected = detectedZone !== null;

  // GA4: checkout opened with something in the bag (sent once per visit to this page).
  const checkoutTrackedRef = useRef(false);
  useEffect(() => {
    if (checkoutTrackedRef.current || cart.length === 0) return;
    checkoutTrackedRef.current = true;
    trackEcommerce('begin_checkout', cart.map(cartEntryToAnalyticsItem));
  }, [cart]);

  useEffect(() => {
    const defaultDate = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
    setDelivery((prev) => (prev.deliveryDate ? prev : { ...prev, deliveryDate: defaultDate }));
  }, []);

  useEffect(() => {
    if (!user) return;
    const addr = user.defaultAddress;
    setDelivery((prev) => ({
      ...prev,
      senderName: prev.senderName || user.name || '',
      senderPhone: prev.senderPhone || toBdMobileInput(user.phone || ''),
      recipientName: prev.recipientName || user.name || '',
      recipientPhone: prev.recipientPhone || toBdMobileInput(user.phone || ''),
      division: prev.division || addr?.division || '',
      district: prev.district || addr?.district || '',
      areaType: prev.areaType || addr?.areaType,
      cityCorporation: prev.cityCorporation || addr?.cityCorporation || '',
      thana: prev.thana || addr?.thana || '',
      union: prev.union || addr?.union || '',
      // Ward and postal code are no longer asked for, so an old saved value is not carried along.
      ward: '',
      area: prev.area || addr?.area || '',
      postalCode: '',
      recipientAddress: prev.recipientAddress || addr?.recipientAddress || '',
      zone: prev.division ? prev.zone : addr?.zone || prev.zone,
    }));
  }, [user]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  if (!catalog) return <CatalogPending />;

  const scrollToFormTop = () => {
    if (formTopRef.current) {
      formTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (placedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 overflow-x-clip">
        <div className="bg-white/90 backdrop-blur-sm border border-[#EBDDD8] rounded-3xl shadow-[0_24px_50px_-36px_rgba(184,107,119,0.55)] p-5 sm:p-10 space-y-6 min-w-0">
          <div className="text-center">
            <CheckCircle2 className="w-12 h-12 mx-auto text-[#4F7D5B]" strokeWidth={1.6} />
            <p className="mt-4 text-xs font-medium uppercase tracking-wider text-[#9A5B13]">
              {tr(
                'Order received · Waiting for confirmation',
                'অর্ডার পেয়েছি · নিশ্চিত হওয়ার অপেক্ষায়'
              )}
            </p>
            <h1 className="mt-1 font-display text-2xl min-[400px]:text-3xl sm:text-4xl font-semibold text-[#231F20]">
              {tr('Thank you for your order', 'অর্ডার করার জন্য ধন্যবাদ')}
            </h1>
            <p className="mt-2 text-sm text-[#6F6561] break-words">
              {tr('Order Number:', 'অর্ডার নম্বর:')}{' '}
              <span className="font-mono font-semibold text-[#231F20]">
                {placedOrder.orderNumber}
              </span>
            </p>
          </div>

          <div className="space-y-2.5 p-4 rounded-xl bg-[#FFF8EE] border border-[#F0D9B5] text-xs sm:text-sm text-[#7D4B12] leading-relaxed">
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                {tr(
                  'Your order is now Pending. We will check it and confirm it. You can see its status anytime in My Account.',
                  'আপনার অর্ডারটি এখন “অপেক্ষায় আছে” অবস্থায় আছে। আমরা দেখে অর্ডারটি নিশ্চিত করব। অর্ডারের অবস্থা যেকোনো সময় "আমার অ্যাকাউন্ট" থেকে দেখতে পারবেন।'
                )}
              </p>
            </div>
            <div className="flex items-start gap-2.5 pt-2 border-t border-[#F0D9B5]/80">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#9E3D47]" />
              <p className="text-[#6E3B43] font-medium">
                {tr(
                  'You can cancel this order from My Account while it is Pending. Once it is confirmed, it cannot be cancelled.',
                  'অর্ডারটি “অপেক্ষায় আছে” অবস্থায় থাকা পর্যন্ত "আমার অ্যাকাউন্ট" থেকে বাতিল করতে পারবেন। নিশ্চিত হয়ে গেলে আর বাতিল করা যাবে না।'
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 py-5 border-y border-[#E7DDD5] text-sm">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#6F6561] mb-1">
                {tr('Sender', 'প্রেরক')}
              </p>
              <p className="font-medium text-[#231F20] break-words">
                {placedOrder.delivery.senderName}
              </p>
              <p className="text-[#6F6561] tabular-nums">{placedOrder.delivery.senderPhone}</p>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#6F6561] mb-1">
                {tr('Recipient', 'প্রাপক')}
              </p>
              <p className="font-medium text-[#231F20] break-words">
                {placedOrder.delivery.recipientName}
              </p>
              <p className="text-[#6F6561] tabular-nums">{placedOrder.delivery.recipientPhone}</p>
              <p className="text-[#6F6561] mt-0.5 leading-relaxed break-words">
                {formatFullDeliveryAddress(placedOrder.delivery)}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            {placedOrder.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-3 min-w-0">
                <span className="text-[#231F20] break-words min-w-0">
                  {num(item.quantity)}× {item.title}
                </span>
                <PriceText
                  amount={item.unitPrice * item.quantity}
                  size="sm"
                  className="shrink-0"
                />
              </div>
            ))}
            <div className="pt-3 border-t border-[#F0E8E1] flex justify-between gap-2 text-[#5A514D]">
              <span>{tr('Subtotal', 'সাবটোটাল')}</span>
              <PriceText
                amount={placedOrder.subtotal}
                size="sm"
                className="font-normal text-[#5A514D]"
              />
            </div>
            {placedOrder.discount > 0 && (
              <div className="flex justify-between gap-2 text-[#234E2E]">
                <span className="min-w-0 break-words">
                  {tr('Discount', 'ছাড়')} ({placedOrder.couponCode})
                </span>
                <span className="tabular-nums shrink-0">− {price(placedOrder.discount)}</span>
              </div>
            )}
            <div className="flex justify-between gap-2 text-[#5A514D]">
              <span>{tr('Delivery', 'ডেলিভারি')}</span>
              <PriceText
                amount={placedOrder.deliveryCharge}
                size="sm"
                freeLabel={tr('Free', 'ফ্রি')}
                className="font-normal text-[#5A514D]"
              />
            </div>
            <div className="pt-3 border-t border-[#D9CCC1] flex justify-between gap-2 font-semibold text-base text-[#231F20]">
              <span>{tr('Total', 'মোট')}</span>
              <PriceText amount={placedOrder.grandTotal} size="md" />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate('account')}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="rounded-xl"
            >
              {tr('View in My Account', 'আমার অ্যাকাউন্টে দেখুন')}
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => navigate('home')}
              className="rounded-xl"
            >
              {tr('Back to Home', 'হোমপেজে যান')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#231F20]">
          {tr('Your bag is empty', 'আপনার ব্যাগ খালি')}
        </h1>
        <p className="mt-2 text-sm text-[#6F6561]">
          {tr(
            'Add a gift box or a gift to your bag before checking out.',
            'চেকআউট করার আগে ব্যাগে একটি গিফট বক্স বা গিফট যোগ করুন।'
          )}
        </p>
        <Button
          variant="primary"
          size="lg"
          onClick={() => navigate('builder', { step: 1 })}
          className="mt-6 rounded-xl"
        >
          {tr('Build Your Gift Box', 'গিফট বক্স তৈরি করুন')}
        </Button>
      </div>
    );
  }

  if (!authReady) {
    return (
      <PageLoader label={tr('Checking your account…', 'আপনার অ্যাকাউন্ট দেখা হচ্ছে…')} />
    );
  }

  if (!user) {
    const previewTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const previewItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    return (
      <div className="max-w-lg mx-auto px-4 py-8 sm:py-12 space-y-5">
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white border border-[#E7DDD5]">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#231F20] min-w-0">
            <ShoppingBag className="w-4 h-4 text-[#B86B77] shrink-0" />
            <span className="truncate">
              {tr(
                `${previewItems} ${previewItems === 1 ? 'item' : 'items'} in your bag`,
                `আপনার ব্যাগে ${num(previewItems)}টি আইটেম আছে`
              )}
            </span>
          </div>
          <PriceText amount={previewTotal} size="sm" className="font-bold shrink-0" />
        </div>

        <AuthPanel
          title={tr('Sign in to place your order', 'অর্ডার করতে সাইন ইন করুন')}
          subtitle={tr(
            'You need an account to order. Sign in or create one, then follow your order from My Account.',
            'অর্ডার করতে একটি অ্যাকাউন্ট লাগবে। সাইন ইন করুন অথবা নতুন অ্যাকাউন্ট খুলুন। পরে "আমার অ্যাকাউন্ট" থেকে অর্ডারের খবর দেখতে পারবেন।'
          )}
          notice={tr(
            'Payment is cash on delivery. You can cancel an order from My Account while it is Pending.',
            'পেমেন্ট হবে ক্যাশ অন ডেলিভারিতে। অর্ডার “অপেক্ষায় আছে” অবস্থায় থাকা পর্যন্ত "আমার অ্যাকাউন্ট" থেকে বাতিল করতে পারবেন।'
          )}
        />

        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate('cart')}
            className="text-xs font-medium text-[#6F6561] hover:text-[#231F20] underline cursor-pointer"
          >
            ← {tr('Back to Bag', 'ব্যাগে ফিরে যান')}
          </button>
        </div>
      </div>
    );
  }

  const isFreeDhaka =
    zoneSelected &&
    catalog.delivery.freeDeliveryThreshold > 0 &&
    cartSubtotal >= catalog.delivery.freeDeliveryThreshold &&
    detectedZone === 'inside-dhaka';

  const deliveryCharge = !zoneSelected
    ? 0
    : isFreeDhaka
    ? 0
    : detectedZone === 'outside-dhaka'
    ? catalog.delivery.outsideDhakaCharge
    : catalog.delivery.insideDhakaCharge;

  const grandTotal = Math.max(0, cartSubtotal - couponDiscount + deliveryCharge);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleLocationPatch = (patch: Partial<DeliveryInfo>) => {
    setDelivery((prev) => ({ ...prev, ...patch }));
  };

  const validateOrderType = (): boolean => {
    if (!orderType) {
      setError(
        tr(
          'Please choose "For Myself" or "Send as Gift" before going to the delivery step.',
          'ডেলিভারি ধাপে যাওয়ার আগে দয়া করে "নিজের জন্য" অথবা "উপহার হিসেবে পাঠান" বেছে নিন।'
        )
      );
      return false;
    }
    return true;
  };

  const validateDeliveryStep = (): boolean => {
    if (!validateOrderType()) {
      setStep(1);
      return false;
    }

    if (!delivery.recipientName.trim() || !delivery.recipientPhone.trim()) {
      setError(
        isGiftOrder
          ? tr(
              "Please enter the recipient's name and mobile number.",
              'দয়া করে প্রাপকের নাম ও মোবাইল নম্বর লিখুন।'
            )
          : tr(
              'Please enter your full name and mobile number.',
              'দয়া করে আপনার পুরো নাম ও মোবাইল নম্বর লিখুন।'
            )
      );
      return false;
    }

    if (!isValidBdMobile(delivery.recipientPhone)) {
      setError(
        isGiftOrder
          ? tr(
              "The recipient's mobile number must be 11 digits and start with 01 (e.g. 01712345678).",
              'প্রাপকের মোবাইল নম্বর ১১ ডিজিটের হতে হবে আর 01 দিয়ে শুরু হতে হবে (যেমন 01712345678)।'
            )
          : tr(
              'Your mobile number must be 11 digits and start with 01 (e.g. 01712345678).',
              'মোবাইল নম্বর ১১ ডিজিটের হতে হবে আর 01 দিয়ে শুরু হতে হবে (যেমন 01712345678)।'
            )
      );
      return false;
    }

    if (!delivery.division.trim() || !delivery.district.trim()) {
      setError(
        tr('Please choose the division and district.', 'দয়া করে বিভাগ ও জেলা বেছে নিন।')
      );
      return false;
    }

    if (!delivery.areaType || !delivery.thana?.trim()) {
      setError(tr('Please choose the Thana / Upazila.', 'দয়া করে থানা / উপজেলা বেছে নিন।'));
      return false;
    }

    if (delivery.areaType === 'city-corporation') {
      if (!delivery.cityCorporation?.trim() || !delivery.area?.trim()) {
        setError(tr('Please write the area / place name.', 'দয়া করে এলাকা / মহল্লার নাম লিখুন।'));
        return false;
      }
    } else if (!delivery.union?.trim()) {
      setError(tr('Please choose the Union / Pourashava.', 'দয়া করে ইউনিয়ন / পৌরসভা বেছে নিন।'));
      return false;
    }

    if (!delivery.recipientAddress.trim()) {
      setError(
        tr(
          'Please write the full address (house, road, village or a nearby landmark).',
          'দয়া করে পূর্ণ ঠিকানা লিখুন (বাসা, রোড, গ্রাম বা কাছের কোনো পরিচিত জায়গা)।'
        )
      );
      return false;
    }

    if (isGiftOrder && (!delivery.senderName.trim() || !delivery.senderPhone.trim())) {
      setError(
        tr(
          "Please enter the sender's name and mobile number.",
          'দয়া করে প্রেরকের নাম ও মোবাইল নম্বর লিখুন।'
        )
      );
      return false;
    }

    if (isGiftOrder && !isValidBdMobile(delivery.senderPhone)) {
      setError(
        tr(
          "The sender's mobile number must be 11 digits and start with 01 (e.g. 01712345678).",
          'প্রেরকের মোবাইল নম্বর ১১ ডিজিটের হতে হবে আর 01 দিয়ে শুরু হতে হবে (যেমন 01712345678)।'
        )
      );
      return false;
    }

    return true;
  };

  const goToStep = (target: CheckoutStep) => {
    setError(null);
    if (target === 1) {
      setStep(1);
      scrollToFormTop();
      return;
    }

    if (!validateOrderType()) {
      setStep(1);
      scrollToFormTop();
      return;
    }

    if (target === 2) {
      setStep(2);
      scrollToFormTop();
      return;
    }

    if (target === 3) {
      if (!validateDeliveryStep()) {
        setStep(2);
        scrollToFormTop();
        return;
      }
      setStep(3);
      scrollToFormTop();
    }
  };

  const handleSelectOrderType = (type: OrderType) => {
    setOrderType(type);
    setError(null);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError(
        tr(
          'Please sign in or create an account to place your order.',
          'অর্ডার করতে দয়া করে সাইন ইন করুন অথবা নতুন অ্যাকাউন্ট খুলুন।'
        )
      );
      return;
    }

    if (step === 1) {
      goToStep(2);
      return;
    }

    if (step === 2) {
      goToStep(3);
      return;
    }

    if (!validateOrderType()) {
      setStep(1);
      scrollToFormTop();
      return;
    }

    if (!validateDeliveryStep()) {
      setStep(2);
      scrollToFormTop();
      return;
    }

    const located: DeliveryInfo = {
      ...delivery,
      ward: '',
      postalCode: '',
      zone: detectedZone ?? 'outside-dhaka',
    };
    const finalDelivery: DeliveryInfo = isGiftOrder
      ? located
      : {
          ...located,
          senderName: delivery.recipientName.trim(),
          senderPhone: delivery.recipientPhone.trim(),
        };

    setSubmitting(true);
    try {
      const order = await api.createOrder({
        items: cart,
        delivery: finalDelivery,
        paymentMethod: 'cod',
        couponCode: appliedCoupon?.code || null,
      });
      trackEcommerce('purchase', cart.map(cartEntryToAnalyticsItem), {
        transaction_id: order.orderNumber,
        value: order.grandTotal,
        shipping: order.deliveryCharge,
        coupon: appliedCoupon?.code || undefined,
      });
      setPlacedOrder(order);
      setLastOrderNumber(order.orderNumber);
      clearCart();
      refreshCatalog();
      notify(
        tr(
          `We have received your order ${order.orderNumber}.`,
          `আপনার অর্ডার ${order.orderNumber} আমরা পেয়েছি।`
        ),
        'success'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr('Could not place the order. Please try again.', 'অর্ডার দেওয়া যায়নি। আবার চেষ্টা করুন।')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const paymentMethodLabel = tr('Cash on Delivery', 'ক্যাশ অন ডেলিভারি');

  const localizedSteps = CHECKOUT_STEPS.map((s) => ({
    ...s,
    label:
      s.id === 1
        ? tr('Order Type', 'অর্ডারের ধরন')
        : s.id === 2
        ? tr('Delivery Details', 'ডেলিভারি তথ্য')
        : tr('Payment', 'পেমেন্ট'),
    shortLabel:
      s.id === 1
        ? tr('Type', 'ধরন')
        : s.id === 2
        ? tr('Delivery', 'ডেলিভারি')
        : tr('Payment', 'পেমেন্ট'),
  }));

  const heading =
    step === 1
      ? lang === 'bn'
        ? { before: '', accent: 'অর্ডারটি', after: ' কার জন্য?' }
        : { before: 'Who is this ', accent: 'order', after: ' for?' }
      : step === 2
      ? lang === 'bn'
        ? { before: '', accent: 'ডেলিভারির তথ্য', after: ' দিন' }
        : { before: 'Add your ', accent: 'delivery details', after: '' }
      : lang === 'bn'
      ? { before: 'মিলিয়ে দেখে ', accent: 'অর্ডার করুন', after: '' }
      : { before: 'Review and ', accent: 'place your order', after: '' };

  return (
    <div className="relative isolate">
    <BrandBackdrop />
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 pb-32 lg:pb-12 overflow-x-clip">
      {/* Header */}
      <div className="pb-1 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/80 border border-[#EBD3D7] pl-1 pr-3 py-1 text-xs xl:text-sm font-medium text-[#7A6A65] tabular-nums shadow-[0_6px_18px_-14px_rgba(184,107,119,0.8)]">
            <span className="px-2 py-0.5 rounded-full bg-[#B86B77] text-white font-semibold">
              {tr(`Step ${step} of 3`, `ধাপ ${num(step)} / ${num(3)}`)}
            </span>
            <span>{tr('Checkout', 'চেকআউট')}</span>
          </p>
          <h1 className="mt-3 font-display text-[1.625rem] min-[400px]:text-3xl sm:text-4xl xl:text-[2.75rem] font-semibold text-[#231F20] text-balance leading-[1.1]">
            {heading.before}
            <span className="text-[#B86B77]">{heading.accent}</span>
            {heading.after}
          </h1>
          <p className="text-sm xl:text-base text-[#6F6561] mt-2">
            {step === 1
              ? tr(
                  'First, tell us if this order is for you or a gift for someone.',
                  'প্রথমে জানান, অর্ডারটি নিজের জন্য নাকি কাউকে উপহার দেবেন।'
                )
              : step === 2
              ? tr(
                  'Enter the mobile number and full delivery address.',
                  'মোবাইল নম্বর আর পূর্ণ ডেলিভারি ঠিকানা লিখুন।'
                )
              : tr(
                  'Check your details once more, then place the order.',
                  'তথ্যগুলো একবার মিলিয়ে নিন, তারপর অর্ডার নিশ্চিত করুন।'
                )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('cart')}
          className="inline-flex items-center gap-1 rounded-full bg-white/80 border border-[#EBD3D7] px-3 py-1.5 text-xs font-medium text-[#9F5561] hover:bg-white self-start sm:self-auto cursor-pointer shrink-0"
        >
          ← {tr('Back to Bag', 'ব্যাগে ফিরে যান')} ({num(totalItems)})
        </button>
      </div>

      {/* Collapsible Order Summary for Mobile & Tablet */}
      <div className="mt-4 lg:hidden bg-white/90 backdrop-blur-sm border border-[#EBDDD8] rounded-3xl shadow-[0_24px_50px_-36px_rgba(184,107,119,0.55)] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowMobileSummary((prev) => !prev)}
          aria-expanded={showMobileSummary}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer hover:bg-[#FCF9F6] transition-colors"
        >
          <span className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#231F20] min-w-0">
            <ShoppingBag className="w-4 h-4 text-[#B86B77] shrink-0" />
            <span className="truncate">
              {showMobileSummary
                ? tr('Hide order summary', 'অর্ডার সামারি লুকান')
                : tr('Show order summary', 'অর্ডার সামারি দেখুন')}{' '}
              ({num(totalItems)}
              {tr(totalItems === 1 ? ' item' : ' items', 'টি আইটেম')})
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#6F6561] shrink-0 transition-transform ${
                showMobileSummary ? 'rotate-180' : ''
              }`}
            />
          </span>
          <PriceText amount={grandTotal} size="sm" className="font-bold text-[#231F20] shrink-0" />
        </button>

        {showMobileSummary && (
          <div className="px-4 pb-4 pt-2 border-t border-[#F0E8E1] space-y-3 text-sm bg-[#FCF9F6]/60">
            <div className="space-y-2 max-h-48 overflow-y-auto scroll-subtle pr-1">
              {cart.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 min-w-0">
                  <span className="text-[#231F20] min-w-0 line-clamp-2 break-words leading-snug">
                    <span className="font-semibold tabular-nums">{num(item.quantity)}×</span> {item.title}
                  </span>
                  <PriceText amount={item.unitPrice * item.quantity} size="sm" className="shrink-0" />
                </div>
              ))}
            </div>
            <div className="pt-2.5 border-t border-[#E7DDD5] space-y-1.5 text-xs sm:text-sm">
              <div className="flex justify-between text-[#5A514D]">
                <span>{tr('Subtotal', 'সাবটোটাল')}</span>
                <PriceText amount={cartSubtotal} size="sm" className="font-normal text-[#5A514D]" />
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#234E2E]">
                  <span className="truncate">
                    {tr('Coupon', 'কুপন')} ({appliedCoupon?.code})
                  </span>
                  <span className="tabular-nums shrink-0">− {price(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5A514D]">
                <span>
                  {tr('Delivery', 'ডেলিভারি')}
                  {zoneSelected
                    ? ` (${
                        detectedZone === 'inside-dhaka'
                          ? tr('Inside Dhaka', 'ঢাকার ভেতরে')
                          : tr('Outside Dhaka', 'ঢাকার বাইরে')
                      })`
                    : ''}
                </span>
                {zoneSelected ? (
                  <PriceText
                    amount={deliveryCharge}
                    size="sm"
                    freeLabel={tr('Free', 'ফ্রি')}
                    className="font-normal text-[#5A514D]"
                  />
                ) : (
                  <span className="text-xs text-[#8E817A]">
                    {tr('Choose your area', 'এলাকা বেছে নিন')}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Responsive 3-Step Progress Bar */}
      <nav
        ref={formTopRef}
        aria-label={tr('Checkout steps', 'চেকআউটের ধাপ')}
        className="mt-4 sm:mt-6 scroll-mt-20 grid grid-cols-3 gap-1.5 sm:gap-3"
      >
        {localizedSteps.map((s) => {
          const isCurrent = step === s.id;
          const isCompleted =
            (s.id === 1 && orderType !== null && step > 1) || (s.id === 2 && step > 2);
          const isLocked = s.id > 1 && !orderType;

          return (
            <button
              key={s.id}
              type="button"
              onClick={() => goToStep(s.id)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`min-w-0 flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 px-2 sm:px-4 py-2.5 sm:py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                isCurrent
                  ? 'bg-[#B86B77] border-[#B86B77] text-white shadow-[0_12px_24px_-14px_rgba(184,107,119,0.95)]'
                  : isCompleted
                  ? 'bg-white/90 border-[#E8CCD1] text-[#231F20] hover:border-[#B86B77]'
                  : isLocked
                  ? 'bg-white/60 border-[#EDE3DE] text-[#9A8E88] hover:border-[#D9CCC1]'
                  : 'bg-white/90 border-[#EBDDD8] text-[#5A514D] hover:border-[#B86B77]'
              }`}
            >
              <span
                className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[0.6875rem] sm:text-xs font-semibold shrink-0 ${
                  isCurrent
                    ? 'bg-white text-[#B86B77]'
                    : isCompleted
                    ? 'bg-[#B86B77] text-white'
                    : 'bg-[#EFE8E1] text-[#6F6561]'
                }`}
              >
                {isCompleted ? <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : num(s.id)}
              </span>
              <span className="min-w-0 truncate text-[0.6875rem] sm:text-sm font-semibold">
                <span className="sm:hidden">{s.shortLabel}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </span>
            </button>
          );
        })}
      </nav>

      <form
        id="checkout-form"
        onSubmit={handlePlaceOrder}
        noValidate
        className="mt-5 sm:mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start"
      >
        <div className="lg:col-span-7 xl:col-span-8 space-y-4 sm:space-y-5 min-w-0">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#FDF2F3] border border-[#EBC7CC] text-xs sm:text-sm text-[#9E3D47] break-words"
            >
              {error}
            </div>
          )}

          {/* STEP 1: MANDATORY ORDER TYPE SELECTION */}
          {step === 1 && (
            <section className="bg-white/90 backdrop-blur-sm border border-[#EBDDD8] rounded-3xl shadow-[0_24px_50px_-36px_rgba(184,107,119,0.55)] p-4 sm:p-7 space-y-5 min-w-0">
              <div className="space-y-1">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#B86B77]">
                  {tr('Step 1 of 3 · Required', 'ধাপ ১/৩ · আবশ্যক')}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#231F20]">
                  {tr('Who is this order for?', 'অর্ডারটি কার জন্য?')}
                </h2>
                <p className="text-xs sm:text-sm text-[#6F6561]">
                  {tr('Choose ', 'ডেলিভারির ঠিকানা দেওয়ার আগে ')}
                  <strong className="text-[#231F20]">{tr('For Myself', 'নিজের জন্য')}</strong>{' '}
                  {tr('or', 'অথবা')}{' '}
                  <strong className="text-[#231F20]">
                    {tr('Send as Gift', 'উপহার হিসেবে পাঠান')}
                  </strong>{' '}
                  {tr('before you add the delivery address.', 'বেছে নিন।')}
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label={tr('Order type', 'অর্ডারের ধরন')}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
              >
                {[
                  {
                    value: 'myself' as const,
                    title: tr('For Myself', 'নিজের জন্য'),
                    description: tr(
                      'Deliver to my own address and mobile number.',
                      'আমার নিজের ঠিকানা ও মোবাইল নম্বরে ডেলিভারি হবে।'
                    ),
                    icon: User,
                  },
                  {
                    value: 'gift' as const,
                    title: tr('Send as Gift', 'উপহার হিসেবে পাঠান'),
                    description: tr(
                      "Send it to someone else. You add their details and yours.",
                      'অন্য কাউকে পাঠান। প্রাপকের তথ্য আর আপনার (প্রেরকের) তথ্য আলাদা করে দেবেন।'
                    ),
                    icon: Gift,
                  },
                ].map((option) => {
                  const Icon = option.icon;
                  const selected = orderType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectOrderType(option.value)}
                      className={`group relative flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl border-2 text-left transition-all cursor-pointer min-w-0 ${
                        selected
                          ? 'bg-[#FBF4F5] border-[#B86B77] shadow-xs ring-2 ring-[#B86B77]/15'
                          : 'bg-[#FCF9F6] border-[#E7DDD5] hover:border-[#C9AEB2] hover:bg-white'
                      }`}
                    >
                      <span
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          selected
                            ? 'bg-[#B86B77] text-white'
                            : 'bg-white border border-[#E7DDD5] text-[#5A514D] group-hover:text-[#B86B77]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <div className="min-w-0 flex-1 pr-6">
                        <p className="text-sm sm:text-base font-semibold text-[#231F20]">
                          {option.title}
                        </p>
                        <p className="mt-1 text-xs text-[#6F6561] leading-relaxed">
                          {option.description}
                        </p>
                      </div>
                      <span
                        className={`absolute top-4 right-4 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                          selected
                            ? 'border-[#B86B77] bg-[#B86B77] text-white'
                            : 'border-[#CFC1B5] bg-white'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-[#F0E8E1]">
                <p className="text-xs text-[#6F6561]">
                  {orderType
                    ? tr(
                        `Selected: ${orderType === 'gift' ? 'Send as Gift' : 'For Myself'}`,
                        `বেছে নিয়েছেন: ${orderType === 'gift' ? 'উপহার হিসেবে পাঠান' : 'নিজের জন্য'}`
                      )
                    : tr(
                        'Choose one to go to the delivery step.',
                        'ডেলিভারি ধাপে যেতে যেকোনো একটি বেছে নিন।'
                      )}
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  disabled={!orderType}
                  onClick={() => goToStep(2)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  className="hidden lg:inline-flex rounded-xl shrink-0"
                >
                  {tr('Continue to Delivery', 'ডেলিভারি ধাপে যান')}
                </Button>
              </div>
            </section>
          )}

          {/* STEP 2: CONTACT & FULL BANGLADESH LOCATION */}
          {step === 2 && orderType && (
            <section className="bg-white/90 backdrop-blur-sm border border-[#EBDDD8] rounded-3xl shadow-[0_24px_50px_-36px_rgba(184,107,119,0.55)] p-4 sm:p-6 space-y-5 min-w-0">
              {/* Compact chosen Order Type bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#FAF6F2] border border-[#E7DDD5]">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#231F20] min-w-0">
                  {isGiftOrder ? (
                    <Gift className="w-4 h-4 text-[#B86B77] shrink-0" />
                  ) : (
                    <User className="w-4 h-4 text-[#B86B77] shrink-0" />
                  )}
                  <span className="truncate">
                    {tr('Order Type:', 'অর্ডারের ধরন:')}{' '}
                    <strong>
                      {isGiftOrder
                        ? tr('Send as Gift', 'উপহার হিসেবে পাঠান')
                        : tr('For Myself', 'নিজের জন্য')}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="text-xs font-semibold text-[#B86B77] hover:underline cursor-pointer shrink-0"
                >
                  {tr('Change', 'বদলান')}
                </button>
              </div>

              <div className="space-y-6">
                {/* 1. Who receives it */}
                <div className="space-y-3">
                  <CheckoutSectionTitle
                    n={1}
                    title={isGiftOrder ? tr('Who is it for?', 'কাকে পাঠাবেন?') : tr('Your details', 'আপনার তথ্য')}
                    hint={
                      isGiftOrder
                        ? tr('The delivery person will call this number.', 'ডেলিভারির সময় এই নম্বরে ফোন করা হবে।')
                        : tr('We will call this number at delivery.', 'ডেলিভারির সময় এই নম্বরে ফোন করা হবে।')
                    }
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="min-w-0">
                      <label className="block text-xs font-medium text-[#5A514D] mb-1">
                        {isGiftOrder ? tr('Recipient name *', 'প্রাপকের নাম *') : tr('Full name *', 'পুরো নাম *')}
                      </label>
                      <Input
                        required
                        type="text"
                        autoComplete="name"
                        value={delivery.recipientName}
                        onChange={(e) => setDelivery({ ...delivery, recipientName: e.target.value })}
                        placeholder={tr('Full name', 'পুরো নাম')}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs font-medium text-[#5A514D] mb-1">
                        {isGiftOrder ? tr('Recipient mobile *', 'প্রাপকের মোবাইল *') : tr('Mobile number *', 'মোবাইল নম্বর *')}
                      </label>
                      <Input
                        required
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        maxLength={11}
                        value={delivery.recipientPhone}
                        onChange={(e) => setDelivery({ ...delivery, recipientPhone: toBdMobileInput(e.target.value) })}
                        placeholder="01XXXXXXXXX"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Where it goes */}
                <div className="space-y-3 pt-5 border-t border-[#F0E8E1] min-w-0">
                  <CheckoutSectionTitle
                    n={2}
                    title={tr('Delivery address', 'ডেলিভারি ঠিকানা')}
                    hint={tr('We deliver anywhere in Bangladesh.', 'সারা বাংলাদেশে ডেলিভারি দেওয়া হয়।')}
                  />
                  <BangladeshLocationSelector delivery={delivery} onChange={handleLocationPatch} />

                  {/* Delivery charge: follows the address, never picked by hand */}
                  <div
                    aria-live="polite"
                    className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border min-w-0 ${
                      zoneSelected ? 'bg-[#FBF4F5] border-[#E9CDD2]' : 'bg-[#FAF6F2] border-dashed border-[#E0D4CA]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Truck className={`w-4 h-4 shrink-0 ${zoneSelected ? 'text-[#B86B77]' : 'text-[#A3958D]'}`} />
                      {zoneSelected ? (
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-[#231F20]">
                            {tr('Delivery charge', 'ডেলিভারি চার্জ')} ·{' '}
                            {detectedZone === 'inside-dhaka' ? tr('Inside Dhaka', 'ঢাকার ভেতরে') : tr('Outside Dhaka', 'ঢাকার বাইরে')}
                          </p>
                          {(detectedZone === 'inside-dhaka' ? catalog.delivery.estimatedInsideDhaka : catalog.delivery.estimatedOutsideDhaka) && (
                            <p className="text-[0.6875rem] text-[#6F6561] leading-snug">
                              {tr('Arrives in', 'পৌঁছাতে সময়')} {detectedZone === 'inside-dhaka' ? catalog.delivery.estimatedInsideDhaka : catalog.delivery.estimatedOutsideDhaka}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-[#6F6561] leading-snug">
                          {tr(
                            'The delivery charge appears once you pick the thana.',
                            'থানা বাছাই করলে ডেলিভারি চার্জ দেখাবে।'
                          )}
                        </p>
                      )}
                    </div>
                    {zoneSelected && (
                      <PriceText amount={deliveryCharge} size="sm" freeLabel={tr('Free', 'ফ্রি')} className="shrink-0" />
                    )}
                  </div>
                </div>

                {/* 3. Sender, for gifts */}
                {isGiftOrder && (
                  <div className="space-y-3 pt-5 border-t border-[#F0E8E1]">
                    <CheckoutSectionTitle
                      n={3}
                      title={tr('From you', 'আপনার তথ্য (প্রেরক)')}
                      hint={tr('So we can reach you about the order.', 'অর্ডার নিয়ে দরকার হলে আপনাকে জানানোর জন্য।')}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="min-w-0">
                        <label className="block text-xs font-medium text-[#5A514D] mb-1">
                          {tr('Your name *', 'আপনার নাম *')}
                        </label>
                        <Input
                          required={isGiftOrder}
                          type="text"
                          value={delivery.senderName}
                          onChange={(e) => setDelivery({ ...delivery, senderName: e.target.value })}
                          placeholder={tr('Your name', 'আপনার নাম')}
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="block text-xs font-medium text-[#5A514D] mb-1">
                          {tr('Your mobile *', 'আপনার মোবাইল *')}
                        </label>
                        <Input
                          required={isGiftOrder}
                          type="tel"
                          inputMode="numeric"
                          maxLength={11}
                          value={delivery.senderPhone}
                          onChange={(e) =>
                            setDelivery({ ...delivery, senderPhone: toBdMobileInput(e.target.value) })
                          }
                          placeholder="01XXXXXXXXX"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[#F0E8E1]">
                  <button
                    type="button"
                    onClick={() => setShowMoreDetails((v) => !v)}
                    className="inline-flex items-center gap-1.5 py-1.5 text-xs font-medium text-[#6F6561] hover:text-[#231F20] cursor-pointer"
                  >
                    <span>
                      {showMoreDetails
                        ? tr('Hide preferred date and delivery note', 'পছন্দের তারিখ ও ডেলিভারি নোট লুকান')
                        : tr('Add a preferred date or delivery note (optional)', 'পছন্দের তারিখ বা ডেলিভারি নোট দিন (ঐচ্ছিক)')}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                        showMoreDetails ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showMoreDetails && (
                    <div className="mt-3 space-y-3.5">
                      <div className="min-w-0">
                        <label className="block text-xs font-medium text-[#5A514D] mb-1">
                          {tr('Preferred Date', 'পছন্দের তারিখ')}
                        </label>
                        <Input
                          type="date"
                          min={new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10)}
                          max={new Date(Date.now() + 6 * 3600_000 + 90 * 86_400_000).toISOString().slice(0, 10)}
                          value={delivery.deliveryDate}
                          onChange={(e) =>
                            setDelivery({ ...delivery, deliveryDate: e.target.value })
                          }
                        />
                      </div>

                      <div className="min-w-0">
                        <label className="block text-xs font-medium text-[#5A514D] mb-1">
                          {tr('Delivery Note', 'ডেলিভারি নোট')}
                        </label>
                        <Textarea
                          rows={2}
                          value={delivery.instructions}
                          onChange={(e) =>
                            setDelivery({ ...delivery, instructions: e.target.value })
                          }
                          placeholder={tr(
                            'Best time to call, keep it a surprise, gate info…',
                            'কখন ফোন করবেন, সারপ্রাইজ রাখতে চান কি না, গেটের তথ্য…'
                          )}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#F0E8E1] flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => goToStep(1)}
                  leftIcon={<ArrowLeft className="w-4 h-4" />}
                  className="rounded-xl"
                >
                  {tr('Back', 'ফিরে যান')}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => goToStep(3)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  className="hidden lg:inline-flex rounded-xl"
                >
                  {tr('Continue to Payment', 'পেমেন্ট ধাপে যান')}
                </Button>
              </div>
            </section>
          )}

          {/* STEP 3: REVIEW & PAYMENT METHOD */}
          {step === 3 && orderType && (
            <div className="space-y-4 sm:space-y-5 min-w-0">
              {/* Review Summary Card */}
              <section className="bg-white/90 backdrop-blur-sm border border-[#EBDDD8] rounded-3xl shadow-[0_24px_50px_-36px_rgba(184,107,119,0.55)] p-4 sm:p-6 space-y-4 min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-semibold text-[#231F20]">
                  {tr('Check Your Order', 'অর্ডারের তথ্য মিলিয়ে নিন')}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div className="p-3.5 rounded-xl bg-[#FAF6F2] border border-[#E7DDD5] space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#6F6561]">
                        {tr('Order Type', 'অর্ডারের ধরন')}
                      </span>
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="text-xs font-semibold text-[#B86B77] hover:underline cursor-pointer"
                      >
                        {tr('Edit', 'এডিট')}
                      </button>
                    </div>
                    <p className="font-semibold text-[#231F20] flex items-center gap-1.5">
                      {isGiftOrder ? (
                        <Gift className="w-4 h-4 text-[#B86B77] shrink-0" />
                      ) : (
                        <User className="w-4 h-4 text-[#B86B77] shrink-0" />
                      )}
                      {isGiftOrder
                        ? tr('Send as Gift', 'উপহার হিসেবে পাঠান')
                        : tr('For Myself', 'নিজের জন্য')}
                    </p>
                    {isGiftOrder && (
                      <p className="text-xs text-[#6F6561] break-words">
                        {tr('From:', 'প্রেরক:')} {delivery.senderName} ({delivery.senderPhone})
                      </p>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF6F2] border border-[#E7DDD5] space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#6F6561]">
                        {isGiftOrder
                          ? tr('Recipient', 'প্রাপক')
                          : tr('Deliver To', 'ডেলিভারি ঠিকানা')}
                      </span>
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        className="text-xs font-semibold text-[#B86B77] hover:underline cursor-pointer"
                      >
                        {tr('Edit', 'এডিট')}
                      </button>
                    </div>
                    <p className="font-semibold text-[#231F20] break-words">
                      {delivery.recipientName} ·{' '}
                      <span className="tabular-nums font-medium">{delivery.recipientPhone}</span>
                    </p>
                    <p className="text-xs text-[#6F6561] leading-relaxed flex items-start gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-[#B86B77] shrink-0 mt-0.5" />
                      <span className="break-words min-w-0">
                        {formatFullDeliveryAddress(delivery)}
                      </span>
                    </p>
                  </div>
                </div>
              </section>

              {/* Payment Method Card */}
              <section className="bg-white/90 backdrop-blur-sm border border-[#EBDDD8] rounded-3xl shadow-[0_24px_50px_-36px_rgba(184,107,119,0.55)] p-4 sm:p-6 space-y-4 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-[#231F20]">
                    {tr('Payment Method', 'পেমেন্টের পদ্ধতি')}
                  </h2>
                  <span className="text-xs text-[#6F6561]">{paymentMethodLabel}</span>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-[#B86B77] bg-[#FAF6F2] p-3.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#B86B77]" />
                  <div>
                    <p className="text-sm font-semibold text-[#231F20]">
                      {tr('Cash on Delivery', 'ক্যাশ অন ডেলিভারি')}
                    </p>
                    <p className="text-xs text-[#6F6561]">
                      {tr('Pay in cash when the order is delivered.', 'অর্ডার ডেলিভারির সময় নগদে টাকা দিন।')}
                    </p>
                  </div>
                </div>

                {/* Order Confirmation & No-Cancellation Policy Notice */}
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FFF8EE] border border-[#F0D9B5] text-xs text-[#7D4B12] leading-relaxed">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#B86B77]" />
                  <span>
                    {tr(
                      'You can cancel from My Account while the order is Pending. Once it is confirmed, it cannot be cancelled.',
                      'অর্ডার “অপেক্ষায় আছে” অবস্থায় থাকা পর্যন্ত "আমার অ্যাকাউন্ট" থেকে বাতিল করতে পারবেন। নিশ্চিত হয়ে গেলে আর বাতিল করা যাবে না।'
                    )}
                  </span>
                </div>

                <div className="pt-2 border-t border-[#F0E8E1] flex items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => goToStep(2)}
                    leftIcon={<ArrowLeft className="w-4 h-4" />}
                    className="rounded-xl"
                  >
                    {tr('Back', 'ফিরে যান')}
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={submitting}
                    className="hidden lg:inline-flex rounded-xl"
                  >
                    {submitting
                      ? tr('Placing order…', 'অর্ডার পাঠানো হচ্ছে…')
                      : `${tr('Place Order', 'অর্ডার নিশ্চিত করুন')} · ${price(grandTotal)}`}
                  </Button>
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Desktop Sticky Order Summary Sidebar */}
        <aside className="hidden lg:block lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 self-start bg-white/90 backdrop-blur-sm border border-[#EBDDD8] rounded-3xl shadow-[0_24px_50px_-36px_rgba(184,107,119,0.55)] p-5 xl:p-6 space-y-4 min-w-0">
          <h2 className="font-display text-xl font-semibold text-[#231F20]">
            {tr('Order Summary', 'অর্ডার সামারি')}
          </h2>
          <div className="space-y-2.5 text-sm max-h-60 overflow-y-auto scroll-subtle pr-1">
            {cart.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 min-w-0">
                <span className="text-[#231F20] min-w-0 line-clamp-2 break-words leading-snug" title={item.title}>
                  <span className="font-semibold tabular-nums">{num(item.quantity)}×</span> {item.title}
                </span>
                <PriceText
                  amount={item.unitPrice * item.quantity}
                  size="sm"
                  className="shrink-0"
                />
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#F0E8E1] space-y-2 text-sm">
            <div className="flex justify-between gap-2 text-[#5A514D]">
              <span>{tr('Subtotal', 'সাবটোটাল')}</span>
              <PriceText amount={cartSubtotal} size="sm" className="font-normal text-[#5A514D]" />
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between gap-2 text-[#234E2E]">
                <span className="truncate">
                  {tr('Coupon', 'কুপন')} ({appliedCoupon?.code})
                </span>
                <span className="tabular-nums shrink-0">− {price(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between gap-2 text-[#5A514D]">
              <span>
                {tr('Delivery', 'ডেলিভারি')}
                {zoneSelected
                  ? ` (${
                      detectedZone === 'inside-dhaka'
                        ? tr('Inside Dhaka', 'ঢাকার ভেতরে')
                        : tr('Outside Dhaka', 'ঢাকার বাইরে')
                    })`
                  : ''}
              </span>
              {zoneSelected ? (
                <PriceText
                  amount={deliveryCharge}
                  size="sm"
                  freeLabel={tr('Free', 'ফ্রি')}
                  className="font-normal text-[#5A514D]"
                />
              ) : (
                <span className="text-xs text-[#8E817A]">
                  {tr('Choose your area', 'এলাকা বেছে নিন')}
                </span>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-[#D9CCC1] flex items-baseline justify-between gap-2">
            <span className="font-medium text-[#231F20]">{tr('Total', 'মোট')}</span>
            <PriceText amount={grandTotal} size="2xl" className="font-display" />
          </div>

          {step === 1 && (
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => goToStep(2)}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="rounded-xl"
            >
              {orderType
                ? tr('Continue to Delivery', 'ডেলিভারি ধাপে যান')
                : tr('Choose Order Type', 'অর্ডারের ধরন বেছে নিন')}
            </Button>
          )}

          {step === 2 && (
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => goToStep(3)}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="rounded-xl"
            >
              {tr('Continue to Payment', 'পেমেন্ট ধাপে যান')}
            </Button>
          )}

          {step === 3 && (
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting}
              className="rounded-xl"
            >
              {submitting
                ? tr('Placing order…', 'অর্ডার পাঠানো হচ্ছে…')
                : `${tr('Place Order', 'অর্ডার নিশ্চিত করুন')} · ${price(grandTotal)}`}
            </Button>
          )}

          {step === 1 && !orderType && (
            <p className="text-[0.6875rem] text-center text-[#8E817A]">
              {tr(
                'Choose "For Myself" or "Send as Gift" to continue.',
                'এগোতে "নিজের জন্য" অথবা "উপহার হিসেবে পাঠান" বেছে নিন।'
              )}
            </p>
          )}

          <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FFF8EE] border border-[#F0D9B5] text-[0.6875rem] text-[#7D4B12] leading-relaxed">
            <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              {tr(
                'Cash on delivery. You can cancel while the order is Pending, not after it is confirmed.',
                'ক্যাশ অন ডেলিভারি। অর্ডার “অপেক্ষায় আছে” অবস্থায় থাকা পর্যন্ত বাতিল করা যাবে, নিশ্চিত হওয়ার পর নয়।'
              )}
            </span>
          </div>
        </aside>
      </form>

      {/* Adaptive Sticky Mobile/Tablet Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/98 backdrop-blur-md border-t border-[#E7DDD5] shadow-[0_-6px_24px_rgba(35,31,32,0.08)] px-3.5 sm:px-6 py-3 pb-safe">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            {step === 1 ? (
              <>
                <p className="text-[0.6875rem] text-[#6F6561] truncate">
                  {orderType
                    ? tr('You chose', 'আপনি বেছে নিয়েছেন')
                    : tr('Who is this order for?', 'অর্ডারটি কার জন্য?')}
                </p>
                <p className="text-sm font-semibold text-[#231F20] truncate">
                  {orderType === 'gift'
                    ? tr('Send as Gift', 'উপহার হিসেবে পাঠান')
                    : orderType === 'myself'
                    ? tr('For Myself', 'নিজের জন্য')
                    : tr('Choose one above', 'ওপর থেকে একটি বেছে নিন')}
                </p>
              </>
            ) : (
              <>
                <p className="text-[0.6875rem] text-[#6F6561]">{tr('Total to pay', 'মোট দিতে হবে')}</p>
                <PriceText amount={grandTotal} size="lg" className="font-bold leading-tight" />
              </>
            )}
          </div>

          {step === 1 && (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => goToStep(2)}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="shrink-0 min-w-[140px] max-w-[220px] rounded-xl"
            >
              {tr('Next Step', 'পরের ধাপ')}
            </Button>
          )}

          {step === 2 && (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => goToStep(3)}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="shrink-0 min-w-[152px] max-w-[220px] rounded-xl"
            >
              {tr('Next: Payment', 'পরের ধাপ: পেমেন্ট')}
            </Button>
          )}

          {step === 3 && (
            <Button
              type="submit"
              form="checkout-form"
              variant="primary"
              size="lg"
              disabled={submitting}
              className="shrink-0 min-w-[152px] max-w-[220px] rounded-xl"
            >
              {submitting ? tr('Placing…', 'পাঠানো হচ্ছে…') : tr('Place Order', 'অর্ডার নিশ্চিত করুন')}
            </Button>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}

function CheckoutSectionTitle({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 w-6 h-6 shrink-0 rounded-full bg-[#231F20] text-white text-[0.6875rem] font-semibold inline-flex items-center justify-center tabular-nums">
        {n}
      </span>
      <div className="min-w-0">
        <h2 className="font-display text-base sm:text-lg font-semibold text-[#231F20] leading-tight">{title}</h2>
        {hint && <p className="mt-0.5 text-[0.75rem] text-[#6F6561] leading-snug">{hint}</p>}
      </div>
    </div>
  );
}

function cartEntryToAnalyticsItem(entry: CartEntry): AnalyticsItem {
  return {
    item_id: entry.productId || entry.readyMadeId || entry.giftConfig?.boxId || entry.id,
    item_name: entry.title,
    item_category:
      entry.type === 'custom-box' ? 'Custom Gift Box' : entry.type === 'ready-made' ? 'Ready-Made Box' : undefined,
    price: entry.unitPrice,
    quantity: entry.quantity,
  };
}
