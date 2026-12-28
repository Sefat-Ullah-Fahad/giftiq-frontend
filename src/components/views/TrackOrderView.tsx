'use client';

import React, { useState } from 'react';
import { CheckCircle2, Circle, PackageSearch, Truck, XCircle } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { api, type TrackedOrder } from '@/lib/api';
import { formatBDT, formatDate } from '@/lib/format';
import { Button, Input } from '@/components/ui';
import type { OrderStatus } from '@/types';

const STATUS_FLOW: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing Gift',
  'Packaging',
  'Shipped',
  'Delivered',
];

const STATUS_BN: Record<OrderStatus, string> = {
  Pending: 'অপেক্ষায় আছে',
  Confirmed: 'কনফার্ম হয়েছে',
  'Preparing Gift': 'উপহার সাজানো হচ্ছে',
  Packaging: 'প্যাক করা হচ্ছে',
  Shipped: 'পাঠানো হয়েছে',
  Delivered: 'ডেলিভারি হয়েছে',
  Cancelled: 'বাতিল হয়েছে',
};

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${formatDate(iso)}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

export function TrackOrderView() {
  const { tr } = useLanguage();
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedOrder | null>(null);

  const statusLabel = (s: string) =>
    tr(s, STATUS_BN[s as OrderStatus] ?? s);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      setResult(await api.trackOrder(orderNumber, phone));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : tr('We could not find this order. Check the order number and mobile number.', 'অর্ডারটি পাওয়া যায়নি। অর্ডার নম্বর ও মোবাইল নম্বর আবার দেখুন।')
      );
    } finally {
      setLoading(false);
    }
  };

  const cancelled = result?.status === 'Cancelled';
  const currentIdx = result ? STATUS_FLOW.indexOf(result.status) : -1;

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6">
      <div className="text-center">
        <div className="flex justify-center mb-3">
          <PackageSearch className="w-10 h-10 text-[#B86B77]" />
        </div>
        <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#231F20]">
          {tr('Track your order', 'আপনার অর্ডার ট্র্যাক করুন')}
        </h1>
        <p className="mt-2 text-sm text-[#6F6561]">
          {tr(
            'Enter your order number and the sender or recipient mobile number given at checkout.',
            'অর্ডার নম্বর আর চেকআউটে দেওয়া প্রেরক বা প্রাপকের মোবাইল নম্বর লিখুন।'
          )}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E7DDD5] rounded-2xl p-4 sm:p-6 space-y-4"
      >
        <Input
          id="track-order-number"
          label={tr('Order number', 'অর্ডার নম্বর')}
          placeholder="KB-2026-1001"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          required
          minLength={3}
          maxLength={80}
        />
        <Input
          id="track-phone"
          label={tr('Mobile number', 'মোবাইল নম্বর')}
          placeholder="01XXXXXXXXX"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
          minLength={6}
          maxLength={32}
        />
        {error && <p className="text-sm text-[#9E3D47]">{error}</p>}
        <Button type="submit" fullWidth loading={loading}>
          {tr('Track order', 'ট্র্যাক করুন')}
        </Button>
      </form>

      {result && (
        <div className="bg-white border border-[#E7DDD5] rounded-2xl p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8A756E]">
                {tr('Order', 'অর্ডার')}
              </p>
              <p className="font-semibold text-lg text-[#231F20]">{result.orderNumber}</p>
              <p className="text-xs text-[#6F6561]">{formatDateTime(result.createdAt)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wider text-[#8A756E]">
                {tr('Total', 'মোট')}
              </p>
              <p className="font-semibold text-lg text-[#231F20]">{formatBDT(result.grandTotal)}</p>
            </div>
          </div>

          <div
            className={`rounded-xl px-4 py-3 text-sm font-medium ${
              cancelled ? 'bg-[#FDF2F3] text-[#9E3D47]' : 'bg-[#F4EDE7] text-[#231F20]'
            }`}
          >
            {tr('Status:', 'অর্ডারের অবস্থা:')} {statusLabel(result.status)}
          </div>

          {(result.courier || result.trackingNumber) && (
            <div className="flex items-start gap-2 text-sm text-[#5A514D]">
              <Truck className="w-4 h-4 mt-0.5 shrink-0 text-[#B86B77]" />
              <span>
                {result.courier && (
                  <>
                    {tr('Courier:', 'কুরিয়ার:')} <b>{result.courier}</b>
                  </>
                )}
                {result.courier && result.trackingNumber && ' · '}
                {result.trackingNumber && (
                  <>
                    {tr('Tracking no:', 'ট্র্যাকিং নম্বর:')} <b>{result.trackingNumber}</b>
                  </>
                )}
              </span>
            </div>
          )}

          {!cancelled && (
            <ol className="space-y-2.5">
              {STATUS_FLOW.map((s, idx) => {
                const done = idx <= currentIdx;
                return (
                  <li key={s} className="flex items-center gap-2.5 text-sm">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-[#2F7D57]" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#CFC4BC]" />
                    )}
                    <span className={done ? 'text-[#231F20] font-medium' : 'text-[#9A8F8A]'}>
                      {statusLabel(s)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          {result.history.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8A756E] mb-2">
                {tr('Updates', 'আপডেট')}
              </p>
              <ul className="space-y-2">
                {result.history.map((h, i) => (
                  <li key={`${h.status}-${h.at}-${i}`} className="flex gap-2.5 text-sm">
                    {h.status === 'Cancelled' ? (
                      <XCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#9E3D47]" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#B86B77]" />
                    )}
                    <div>
                      <p className="text-[#231F20] font-medium">{statusLabel(h.status)}</p>
                      <p className="text-xs text-[#6F6561]">
                        {formatDateTime(h.at)}
                        {h.note ? ` · ${h.note}` : ''}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
