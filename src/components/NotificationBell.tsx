'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bell, CheckCheck, MessageSquare, PackageX, ShoppingBag, Truck } from 'lucide-react';
import { useNotifications } from '@/context/NotificationContext';
import { useLanguage } from '@/context/LanguageContext';
import { describeNotification } from '@/lib/notificationText';
import type { AppNotification, NotificationType } from '@/types';

const ICONS: Record<NotificationType, React.ComponentType<{ className?: string }>> = {
  order_new: ShoppingBag,
  order_cancelled: PackageX,
  message_new: MessageSquare,
  stock_low: AlertTriangle,
  stock_out: PackageX,
  order_status: Truck,
  message_reply: MessageSquare,
};

const ICON_TONE: Record<NotificationType, string> = {
  order_new: 'bg-[#DCFCE7] text-[#166534]',
  order_cancelled: 'bg-[#FEE2E2] text-[#991B1B]',
  message_new: 'bg-[#E0E7FF] text-[#3730A3]',
  stock_low: 'bg-[#FEF3C7] text-[#92400E]',
  stock_out: 'bg-[#FEE2E2] text-[#991B1B]',
  order_status: 'bg-[#F7ECEE] text-[#9F5561]',
  message_reply: 'bg-[#E0E7FF] text-[#3730A3]',
};

function timeAgo(iso: string, tr: (en: string, bn: string) => string, num: (v: number) => string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return tr('just now', 'এইমাত্র');
  if (mins < 60) return tr(`${mins} min ago`, `${num(mins)} মিনিট আগে`);
  const hours = Math.round(mins / 60);
  if (hours < 24) return tr(`${hours} h ago`, `${num(hours)} ঘণ্টা আগে`);
  const days = Math.round(hours / 24);
  return tr(`${days} d ago`, `${num(days)} দিন আগে`);
}

/**
 * Bell with unread count and a dropdown of recent notifications.
 * `variant` only changes the look: the storefront header or the admin console.
 */
export function NotificationBell({
  variant,
  onOpen,
}: {
  variant: 'store' | 'admin';
  onOpen: (n: AppNotification) => void;
}) {
  const { items, unread, loaded, markRead } = useNotifications();
  const { tr, num, price, statusLabel } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const isAdmin = variant === 'admin';
  const buttonCls = isAdmin
    ? 'relative w-9 h-9 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#0F172A] cursor-pointer'
    : 'relative inline-flex items-center justify-center w-9 h-9 rounded-full text-[#231F20] hover:text-[#B86B77] hover:bg-[#F7ECEE] transition-colors cursor-pointer';
  const badgeLabel = unread > 99 ? '99+' : num(unread);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={tr(`Notifications, ${unread} unread`, `নোটিফিকেশন, ${num(unread)}টি নতুন`)}
        aria-expanded={open}
        className={buttonCls}
      >
        <Bell className={isAdmin ? 'w-4 h-4' : 'w-5 h-5'} strokeWidth={isAdmin ? 2 : 1.7} />
        {unread > 0 && (
          <span
            className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-white text-[0.625rem] font-bold flex items-center justify-center tabular-nums ring-2 ring-white leading-none ${
              isAdmin ? 'bg-[#DC2626]' : 'bg-[#B86B77]'
            }`}
          >
            {badgeLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[4.25rem] sm:top-auto sm:mt-2 sm:w-[22rem] rounded-xl bg-white border shadow-xl z-50 overflow-hidden ${
            isAdmin ? 'border-[#E2E8F0]' : 'border-[#E7DDD5]'
          }`}
          role="dialog"
          aria-label={tr('Notifications', 'নোটিফিকেশন')}
        >
          <div className="px-4 py-2.5 border-b border-[#F1F5F9] flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#0F172A]">{tr('Notifications', 'নোটিফিকেশন')}</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => void markRead()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                {tr('Mark all read', 'সব পড়া হয়েছে')}
              </button>
            )}
          </div>

          {!loaded ? (
            <p className="px-4 py-8 text-center text-xs text-[#64748B]">{tr('Loading…', 'লোড হচ্ছে…')}</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-[#64748B]">
              {tr('No notifications yet.', 'এখনো কোনো নোটিফিকেশন নেই।')}
            </p>
          ) : (
            <ul className="max-h-[min(24rem,70vh)] overflow-y-auto divide-y divide-[#F1F5F9]">
              {items.map((n) => {
                const Icon = ICONS[n.type] ?? Bell;
                const text = describeNotification(n, { tr, num, price, statusLabel });
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!n.read) void markRead([n.id]);
                        setOpen(false);
                        onOpen(n);
                      }}
                      className={`w-full px-4 py-3 text-left flex items-start gap-3 hover:bg-[#F8FAFC] transition-colors cursor-pointer ${
                        n.read ? '' : 'bg-[#FFFBF5]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center ${
                          ICON_TONE[n.type] ?? 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#0F172A] truncate">{text.title}</span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-[#DC2626] shrink-0" aria-hidden="true" />}
                        </span>
                        <span className="block text-xs text-[#475569] mt-0.5 line-clamp-2">{text.body}</span>
                        <span className="block text-[0.6875rem] text-[#94A3B8] mt-1">{timeAgo(n.createdAt, tr, num)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
