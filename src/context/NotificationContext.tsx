'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { describeNotification, NOTIFICATIONS_EVENT } from '@/lib/notificationText';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import type { AppNotification } from '@/types';

/** How often an open, visible tab asks for new notifications. */
const POLL_MS = 10_000;
/** Each check looks a little further back than the last one, so a row saved slightly late is not missed. */
const OVERLAP_MS = 15_000;
const MAX_KEPT = 50;

interface NotificationContextValue {
  items: AppNotification[];
  unread: number;
  loaded: boolean;
  markRead: (ids?: string[]) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

/** A short two-note chime for new orders on the admin dashboard (no sound file needed). */
function playChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = 'sine';
      const t = ctx.currentTime + i * 0.16;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
    window.setTimeout(() => void ctx.close(), 800);
  } catch {
    // Browsers may block sound until the page is clicked; the toast still shows.
  }
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user, notify } = useStore();
  const { tr, num, price, statusLabel } = useLanguage();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const cursorRef = useRef<string | null>(null);
  const seenRef = useRef<Set<string>>(new Set());
  const fmtRef = useRef({ tr, num, price, statusLabel });
  fmtRef.current = { tr, num, price, statusLabel };

  const userId = user?.id;
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    setItems([]);
    setUnread(0);
    setLoaded(false);
    cursorRef.current = null;
    seenRef.current = new Set();
    if (!userId) return;

    let stopped = false;
    let busy = false;

    const check = async () => {
      if (busy || stopped) return;
      if (cursorRef.current && document.hidden) return; // no polling in a background tab
      busy = true;
      try {
        if (!cursorRef.current) {
          const res = await api.notifications();
          if (stopped) return;
          res.items.forEach((n) => seenRef.current.add(n.id));
          setItems(res.items);
          setUnread(res.unread);
          setLoaded(true);
          cursorRef.current = res.items[0]?.createdAt ?? res.serverTime;
          return;
        }
        const after = new Date(new Date(cursorRef.current).getTime() - OVERLAP_MS).toISOString();
        const res = await api.notifications(after);
        if (stopped) return;
        setUnread(res.unread);
        const fresh = res.items.filter((n) => !seenRef.current.has(n.id));
        if (res.items.length > 0) {
          const newest = res.items[res.items.length - 1].createdAt;
          if (newest > cursorRef.current) cursorRef.current = newest;
        }
        if (fresh.length === 0) return;
        fresh.forEach((n) => seenRef.current.add(n.id));
        setItems((prev) => [...[...fresh].reverse(), ...prev].slice(0, MAX_KEPT));

        // Show the newest few as toasts; more than that would cover the page.
        fresh.slice(-3).forEach((n) => {
          const text = describeNotification(n, fmtRef.current);
          notify(text.body, n.type === 'stock_out' ? 'error' : 'success', { title: text.title, duration: 7000 });
        });
        if (isAdmin && fresh.some((n) => n.type === 'order_new')) playChime();
        window.dispatchEvent(new CustomEvent(NOTIFICATIONS_EVENT, { detail: fresh }));
      } catch {
        // Tried again on the next tick.
      } finally {
        busy = false;
      }
    };

    void check();
    const id = window.setInterval(() => void check(), POLL_MS);
    const onVisible = () => {
      if (!document.hidden) void check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [userId, isAdmin, notify]);

  const itemsRef = useRef(items);
  itemsRef.current = items;

  const markRead = useCallback(async (ids?: string[]) => {
    const target = ids ? new Set(ids) : null;
    const newlyRead = itemsRef.current.filter((n) => !n.read && (!target || target.has(n.id))).length;
    setUnread((u) => (target ? Math.max(0, u - newlyRead) : 0));
    setItems((prev) => prev.map((n) => (!target || target.has(n.id) ? { ...n, read: true } : n)));
    try {
      await api.markNotificationsRead(ids);
    } catch {
      // The next check brings back the real unread count.
    }
  }, []);

  const value = useMemo(() => ({ items, unread, loaded, markRead }), [items, unread, loaded, markRead]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
}
