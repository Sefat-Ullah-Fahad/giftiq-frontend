'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Bell,
  Box,
  ExternalLink,
  FolderTree,
  Gift,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  PackageCheck,
  Plus,
  RefreshCw,
  Ribbon,
  Scale,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { CapacityManagementPanel } from '@/components/admin/CapacityManagementPanel';
import {
  BoxesPanel,
  CardDesignsPanel,
  CategoriesPanel,
  confirmAction,
  CouponsPanel,
  PapersPanel,
  ProductsPanel,
  ReadyMadePanel,
  RibbonsPanel,
  runAdminAction,
} from '@/components/admin/AdminCatalogPanels';
import { LanguageToggle } from '@/components/LanguageToggle';
import { OrderDetailCard } from '@/components/orders/OrderDetailCard';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { api } from '@/lib/api';
import { friendlyAuthError } from '@/lib/authErrors';
import { SupportInbox } from '@/components/admin/SupportInbox';
import { CatalogPending } from '@/components/ui';
import { AdminTabSkeleton, type AdminSkeletonKind } from '@/components/admin/AdminTabSkeleton';
import { isValidImageUrl } from '@/lib/safeUrl';
import { isSyntheticPhoneEmail } from '@/lib/avatar';
import { formatBDT, formatDate } from '@/lib/format';
import type {
  ContactMessage,
  Coupon,
  DeliverySettings,
  Order,
  OrderStatus,
  Product,
  SiteSettings,
  UserProfile,
} from '@/types';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'users'
  | 'messages'
  | 'products'
  | 'ready-made'
  | 'boxes'
  | 'papers'
  | 'ribbons'
  | 'cards'
  | 'categories'
  | 'coupons'
  | 'capacity'
  | 'settings';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing Gift',
  'Packaging',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const LOGO_SRC = '/assets/aistudio/Gemini_Generated_Image__18_-Photoroom_cdb80805.png';

function SidebarCategoryIcon({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const cleanSrc = src && isValidImageUrl(src) ? src.trim() : '';

  useEffect(() => {
    setFailed(false);
  }, [cleanSrc]);

  if (!cleanSrc || failed) {
    return <Tag className="w-4 h-4 shrink-0 opacity-80" />;
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-4 h-4 rounded object-cover shrink-0 bg-[#1E293B]"
    />
  );
}

export function AdminView() {
  const { user, authReady, catalog, login, loginWithGoogle, logout, refreshCatalog, navigate, notify } =
    useStore();
  const { tr, num, statusLabel } = useLanguage();

  // tab/selectedCategorySlug drive the (heavy) panel render inside a transition;
  // navTab/navCategory update instantly so the sidebar and a skeleton respond at once.
  const [tab, setTab] = useState<AdminTab>('overview');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [navTab, setNavTab] = useState<AdminTab>('overview');
  const [navCategory, setNavCategory] = useState<string | null>(null);
  const [, startTabTransition] = useTransition();
  const [adminDataLoaded, setAdminDataLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [overview, setOverview] = useState<{
    stats: {
      totalOrders: number;
      totalRevenue: number;
      newOrdersCount: number;
      pendingOrders: number;
      completedOrders: number;
      totalCustomers: number;
      totalAdmins: number;
      totalProducts: number;
      lowStockCount: number;
    };
    lowStockProducts: Product[];
    recentOrders: Order[];
    customers: UserProfile[];
    messages: ContactMessage[];
    coupons: Coupon[];
  } | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');

  const [deliveryDraft, setDeliveryDraft] = useState(catalog?.delivery);
  const [settingsDraft, setSettingsDraft] = useState(catalog?.settings);
  // Unsaved-edit flags so background catalog refreshes don't overwrite the forms.
  const [deliveryDirty, setDeliveryDirty] = useState(false);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [savingDelivery, setSavingDelivery] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!catalog) return;
    if (!deliveryDirty) setDeliveryDraft(catalog.delivery);
    if (!settingsDirty) setSettingsDraft(catalog.settings);
  }, [catalog, deliveryDirty, settingsDirty]);

  const patchDelivery = (patch: Partial<DeliverySettings>) => {
    setDeliveryDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setDeliveryDirty(true);
  };

  const patchSettings = (patch: Partial<SiteSettings>) => {
    setSettingsDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setSettingsDirty(true);
  };

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    try {
      const [ov, ords] = await Promise.all([api.adminOverview(), api.adminOrders()]);
      setOverview(ov);
      setOrders(ords);
      setSelectedOrder((prev) =>
        prev ? ords.find((o) => o.id === prev.id) || ords[0] || null : prev
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    } finally {
      setAdminDataLoaded(true);
    }
  }, [user, notify]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  // Live order notifications: every 20s ask the backend a tiny "anything new?" question
  // (one small query) and reload the full overview + orders only when the answer changed.
  const lastPulseRef = useRef<string | null>(null);
  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    let stopped = false;
    const check = async () => {
      if (document.hidden) return; // don't poll while the tab is in the background
      try {
        const { signature } = await api.adminPulse();
        if (stopped) return;
        if (lastPulseRef.current !== null && lastPulseRef.current !== signature) {
          void loadAdminData();
        }
        lastPulseRef.current = signature;
      } catch {
        // A failed check is retried on the next tick; the full data stays on screen.
      }
    };
    void check();
    const intervalId = window.setInterval(() => void check(), 20_000);
    // Coming back to the tab: check right away instead of waiting for the next tick
    const onVisible = () => {
      if (!document.hidden) void check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [user, loadAdminData]);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  const pendingOrdersList = useMemo(
    () => orders.filter((o) => o.status === 'Pending'),
    [orders]
  );
  const newOrderCount = pendingOrdersList.length;
  const openMessageCount = useMemo(
    () => (overview?.messages ?? []).filter((m) => !m.resolved).length,
    [overview?.messages]
  );

  const orderCountByUserId = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      if (o.userId) map.set(o.userId, (map.get(o.userId) || 0) + 1);
    }
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.delivery.senderName.toLowerCase().includes(q) ||
        o.delivery.senderPhone.toLowerCase().includes(q) ||
        o.delivery.recipientName.toLowerCase().includes(q) ||
        o.delivery.recipientPhone.toLowerCase().includes(q) ||
        (o.paymentReference || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderFilter, orderSearch]);

  const sortedCategories = useMemo(() => {
    if (!catalog?.categories) return [];
    return [...catalog.categories].sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
    );
  }, [catalog?.categories]);

  const productCountByCategory = useMemo(() => {
    const map = new Map<string, number>();
    if (!catalog?.products) return map;
    for (const p of catalog.products) {
      map.set(p.category, (map.get(p.category) || 0) + 1);
    }
    return map;
  }, [catalog?.products]);

  const activeCategory = useMemo(
    () =>
      selectedCategorySlug
        ? sortedCategories.find((c) => c.slug === selectedCategorySlug) || null
        : null,
    [selectedCategorySlug, sortedCategories]
  );

  // If the currently viewed category gets deleted, return cleanly to Categories
  useEffect(() => {
    if (
      selectedCategorySlug &&
      catalog &&
      !catalog.categories.some((c) => c.slug === selectedCategorySlug)
    ) {
      setSelectedCategorySlug(null);
      setTab('categories');
      setNavCategory(null);
      setNavTab('categories');
    }
  }, [selectedCategorySlug, catalog]);

  const filteredUsers = useMemo(() => {
    const list = overview?.customers || [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
    );
  }, [overview?.customers, userSearch]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr(null);
    setLoggingIn(true);
    try {
      const logged = await login(loginForm.email, loginForm.password);
      if (logged.role !== 'admin') {
        setLoginErr(
          tr(
            'This account does not have admin access yet.',
            'এই অ্যাকাউন্টে অ্যাডমিন অ্যাক্সেস নেই।'
          )
        );
      } else {
        notify(tr('Welcome to the Admin Console.', 'অ্যাডমিন ড্যাশবোর্ডে স্বাগতম।'), 'success', { title: tr('Signed in', 'সাইন ইন হয়েছে') });
      }
    } catch (err) {
      setLoginErr(friendlyAuthError(err, { mode: 'login', method: 'email' }, tr).message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleAdminGoogleLogin = async () => {
    setLoginErr(null);
    setLoggingIn(true);
    try {
      const logged = await loginWithGoogle();
      if (logged.role === 'admin') {
        notify(tr('Welcome to the Admin Console.', 'অ্যাডমিন ড্যাশবোর্ডে স্বাগতম।'), 'success', { title: tr('Signed in', 'সাইন ইন হয়েছে') });
      }
    } catch (err) {
      setLoginErr(friendlyAuthError(err, { mode: 'login', method: 'google' }, tr).message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('home');
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (updatingOrderId) return;
    const current = orders.find((o) => o.id === orderId);
    if (current?.status === status) return;
    if (
      status === 'Cancelled' &&
      !(await confirmAction(
        tr(
          `Order ${current?.orderNumber ?? ''} will be cancelled and the customer will see it as cancelled.`,
          `অর্ডার ${current?.orderNumber ?? ''} বাতিল হবে, কাস্টমারও এটি বাতিল হিসেবে দেখবেন।`
        ),
        {
          variant: 'danger',
          title: tr('Cancel this order?', 'অর্ডারটি বাতিল করবেন?'),
          confirmLabel: tr('Cancel order', 'অর্ডার বাতিল করুন'),
          cancelLabel: tr('Keep order', 'অর্ডার রাখুন'),
        }
      ))
    ) {
      return;
    }
    setUpdatingOrderId(orderId);
    await runAdminAction(
      notify,
      async () => {
        const updated = await api.adminUpdateOrder(orderId, status);
        await loadAdminData();
        setSelectedOrder((prev) => (prev?.id === orderId ? updated : prev));
      },
      tr(`Order marked as ${status}.`, `অর্ডার স্ট্যাটাস আপডেট হয়েছে: ${statusLabel(status)}।`)
    );
    setUpdatingOrderId(null);
  };

  const handleSaveDelivery = async () => {
    if (!deliveryDraft || savingDelivery) return;
    setSavingDelivery(true);
    const ok = await runAdminAction(
      notify,
      async () => {
        await api.adminUpdateDelivery({
          insideDhakaCharge: Math.max(0, Number(deliveryDraft.insideDhakaCharge) || 0),
          outsideDhakaCharge: Math.max(0, Number(deliveryDraft.outsideDhakaCharge) || 0),
          freeDeliveryThreshold: Math.max(0, Number(deliveryDraft.freeDeliveryThreshold) || 0),
          estimatedInsideDhaka: (deliveryDraft.estimatedInsideDhaka || '').trim(),
          estimatedOutsideDhaka: (deliveryDraft.estimatedOutsideDhaka || '').trim(),
        });
        await refreshCatalog();
      },
      tr('Delivery settings saved.', 'ডেলিভারি সেটিংস সেভ হয়েছে।')
    );
    // Clearing the flag after the refresh lets the effect re-sync from the saved catalog.
    if (ok) setDeliveryDirty(false);
    setSavingDelivery(false);
  };

  const handleSaveSettings = async () => {
    if (!settingsDraft || savingSettings) return;
    if (!settingsDraft.storeName.trim()) {
      notify(tr('Store name is required.', 'স্টোরের নাম দেওয়া বাধ্যতামূলক।'), 'error');
      return;
    }
    setSavingSettings(true);
    const ok = await runAdminAction(
      notify,
      async () => {
        await api.adminUpdateSettings({
          storeName: settingsDraft.storeName.trim(),
          tagline: (settingsDraft.tagline || '').trim(),
          contactPhone: (settingsDraft.contactPhone || '').trim(),
          contactEmail: (settingsDraft.contactEmail || '').trim(),
          address: (settingsDraft.address || '').trim(),
          announcementBar: (settingsDraft.announcementBar || '').trim(),
          showAnnouncement: Boolean(settingsDraft.showAnnouncement),
          basicCardPrice: Math.max(0, Number(settingsDraft.basicCardPrice) || 0),
          premiumCardPrice: Math.max(0, Number(settingsDraft.premiumCardPrice) || 0),
          customCardPrice: Math.max(0, Number(settingsDraft.customCardPrice) || 0),
        });
        await refreshCatalog();
      },
      tr('Store settings saved.', 'স্টোর সেটিংস সেভ হয়েছে।')
    );
    if (ok) setSettingsDirty(false);
    setSavingSettings(false);
  };

  const handleToggleUserRole = async (target: UserProfile) => {
    const nextRole = target.role === 'admin' ? 'customer' : 'admin';
    const confirmed = await confirmAction(
      nextRole === 'admin'
        ? tr(
            `Give ${target.name} full admin access?`,
            `${target.name}-কে সম্পূর্ণ অ্যাডমিন অ্যাক্সেস দেবেন?`
          )
        : tr(
            `Remove admin access from ${target.name}?`,
            `${target.name}-এর অ্যাডমিন অ্যাক্সেস সরিয়ে দেবেন?`
          ),
      {
        variant: nextRole === 'admin' ? 'default' : 'danger',
        title: nextRole === 'admin' ? tr('Make admin?', 'অ্যাডমিন বানাবেন?') : tr('Remove admin?', 'অ্যাডমিন সরাবেন?'),
        confirmLabel: nextRole === 'admin' ? tr('Make admin', 'অ্যাডমিন বানান') : tr('Remove admin', 'অ্যাডমিন সরান'),
      }
    );
    if (!confirmed) return;
    try {
      await api.adminSetUserRole(target.id, nextRole);
      await loadAdminData();
      notify(
        nextRole === 'admin'
          ? tr(`${target.name} is now an admin.`, `${target.name}-কে অ্যাডমিন করা হয়েছে।`)
          : tr(`${target.name} is now a customer.`, `${target.name}-এর অ্যাডমিন অ্যাক্সেস সরানো হয়েছে।`),
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update role.', 'error');
    }
  };

  // Wait for the session check so signed-in admins don't see the login form flash.
  if (!authReady) return <CatalogPending />;

  // ==================== ADMIN LOGIN GATE ====================
  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#CBD5E1] p-7 sm:p-8 space-y-6 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center overflow-hidden mb-3">
              <img
                src={LOGO_SRC}
                alt="Giftiq"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain scale-[1.5]"
              />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#0F172A]">
              {tr('Giftiq Admin Console', 'Giftiq অ্যাডমিন কনসোল')}
            </h1>
            <p className="mt-1 text-xs text-[#64748B]">
              {tr(
                'Sign in with an admin account to manage orders, users, and catalog.',
                'অর্ডার, ইউজার এবং পণ্য পরিচালনা করতে অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।'
              )}
            </p>
          </div>

          {loginErr && (
            <div role="alert" className="p-3 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] text-xs text-[#991B1B]">
              {loginErr}
            </div>
          )}

          {user && user.role !== 'admin' ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg bg-[#FEF3C7] border border-[#FCD34D] text-[0.8125rem] text-[#78350F] leading-relaxed">
                {tr(
                  `You are signed in as ${isSyntheticPhoneEmail(user.email) ? user.phone : user.email}, which does not have admin access.`,
                  `আপনি ${isSyntheticPhoneEmail(user.email) ? user.phone : user.email} দিয়ে লগইন করে আছেন, এই অ্যাকাউন্টে অ্যাডমিন অ্যাক্সেস নেই।`
                )}
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg cursor-pointer transition-colors"
              >
                {tr('Sign out and use another account', 'লগআউট করে অন্য অ্যাকাউন্ট ব্যবহার করুন')}
              </button>
            </div>
          ) : (
          <>
          <button
            type="button"
            onClick={() => void handleAdminGoogleLogin()}
            disabled={loggingIn}
            className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#0F172A] transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {tr('Continue with Google', 'গুগল দিয়ে চালিয়ে যান')}
          </button>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E2E8F0]" />
            <span className="text-[0.6875rem] text-[#94A3B8]">{tr('or use email', 'অথবা ইমেইল দিয়ে')}</span>
            <div className="h-px flex-1 bg-[#E2E8F0]" />
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                {tr('Email', 'ইমেইল')}
              </label>
              <input
                required
                type="email"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                placeholder="admin@example.com"
                className="w-full px-3 py-2.5 text-sm text-[#0F172A] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F172A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                {tr('Password', 'পাসওয়ার্ড')}
              </label>
              <input
                required
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                placeholder={tr('Enter password', 'পাসওয়ার্ড লিখুন')}
                className="w-full px-3 py-2.5 text-sm text-[#0F172A] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F172A]"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg cursor-pointer transition-colors"
            >
              {loggingIn ? tr('Signing in…', 'লগইন হচ্ছে…') : tr('Sign In to Console', 'কনসোলে লগইন করুন')}
            </button>
          </form>
          </>
          )}

          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
            <Link href="/" className="hover:text-[#0F172A] font-medium">
              ← {tr('Back to Store', 'স্টোরে ফিরে যান')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!catalog) return <CatalogPending />;

  const navGroups: Array<{
    heading: string;
    items: Array<{
      id: AdminTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
    }>;
  }> = [
    {
      heading: tr('Operations', 'অপারেশন'),
      items: [
        { id: 'overview', label: tr('Overview', 'ওভারভিউ'), icon: LayoutDashboard },
        {
          id: 'orders',
          label: tr('Orders', 'অর্ডার'),
          icon: ShoppingBag,
          badge: newOrderCount > 0 ? newOrderCount : undefined,
        },
        {
          id: 'messages',
          label: tr('Support Messages', 'সাপোর্ট বার্তা'),
          icon: MessageSquare,
          badge: openMessageCount > 0 ? openMessageCount : undefined,
        },
        { id: 'users', label: tr('Users & Roles', 'ইউজার ও রোল'), icon: Users },
      ],
    },
    {
      heading: tr('Catalog', 'ক্যাটালগ'),
      items: [
        { id: 'products', label: tr('All Products', 'সব পণ্য'), icon: Gift },
        { id: 'ready-made', label: tr('Ready-Made', 'রেডি-মেড বক্স'), icon: PackageCheck },
        { id: 'categories', label: tr('Categories', 'ক্যাটাগরি'), icon: FolderTree },
        { id: 'boxes', label: tr('Gift Boxes', 'গিফট বক্স'), icon: Box },
        { id: 'papers', label: tr('Wrapping Papers', 'র‍্যাপিং পেপার'), icon: Layers },
        { id: 'ribbons', label: tr('Ribbons & Bows', 'রিবন ও বো'), icon: Ribbon },
        { id: 'cards', label: tr('Message Cards', 'মেসেজ কার্ড'), icon: Mail },
      ],
    },
    {
      heading: tr('Store', 'স্টোর'),
      items: [
        { id: 'coupons', label: tr('Coupons', 'কুপন'), icon: Ticket },
        { id: 'capacity', label: tr('Capacity Rules', 'ক্যাপাসিটি'), icon: Scale },
        { id: 'settings', label: tr('Settings', 'সেটিংস'), icon: Settings },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);
  const navCategoryItem = navCategory ? sortedCategories.find((c) => c.slug === navCategory) || null : null;
  const currentTabLabel =
    navTab === 'products' && navCategoryItem
      ? navCategoryItem.name
      : allNavItems.find((i) => i.id === navTab)?.label || 'Overview';

  const selectTab = (next: AdminTab) => {
    setNavTab(next);
    setNavCategory(null);
    setSidebarOpen(false);
    startTabTransition(() => {
      setTab(next);
      setSelectedCategorySlug(null);
    });
  };

  const selectCategoryProducts = (slug: string) => {
    setNavTab('products');
    setNavCategory(slug);
    setSidebarOpen(false);
    startTabTransition(() => {
      setSelectedCategorySlug(slug);
      setTab('products');
    });
  };

  // Show a skeleton while the next tab renders, or while its data has not arrived yet.
  const tabSwitching = navTab !== tab || navCategory !== selectedCategorySlug;
  const tabNeedsAdminData = ['overview', 'orders', 'users', 'messages', 'coupons'].includes(navTab);
  const showTabSkeleton = tabSwitching || (tabNeedsAdminData && !adminDataLoaded);
  const skeletonKind: AdminSkeletonKind =
    navTab === 'overview'
      ? 'overview'
      : ['orders', 'users', 'messages', 'coupons'].includes(navTab)
        ? 'table'
        : navTab === 'settings' || navTab === 'capacity'
          ? 'form'
          : 'catalog';

  return (
    <div className="min-h-screen flex bg-[#F1F5F9] text-[#0F172A]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ==================== DARK SLATE SIDEBAR ==================== */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 shrink-0 bg-[#0F172A] text-[#CBD5E1] flex flex-col border-r border-[#1E293B] transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 border-b border-[#1E293B] flex items-center justify-between gap-2 shrink-0">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-white overflow-hidden flex items-center justify-center shrink-0">
              <img
                src={LOGO_SRC}
                alt="Giftiq"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain scale-[1.55]"
              />
            </span>
            <span className="min-w-0">
              <span className="block font-brand font-bold text-sm tracking-[0.18em] text-white uppercase leading-none">
                GIFTIQ
              </span>
              <span className="block text-[0.6875rem] text-[#94A3B8] mt-0.5 leading-none">
                {tr('Admin Console', 'অ্যাডমিন কনসোল')}
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-[#94A3B8] hover:text-white cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scroll-subtle">
          {navGroups.map((group, idx) => (
            <React.Fragment key={group.heading}>
              <div className="space-y-1">
                <p className="px-3 text-[0.6875rem] font-medium text-[#64748B]">{group.heading}</p>
                {group.items.map(({ id, label, icon: Icon, badge }) => {
                  const active = navTab === id && !(id === 'products' && navCategory);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectTab(id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1E293B] text-white'
                          : 'text-[#94A3B8] hover:bg-[#1E293B]/60 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </span>
                      {badge !== undefined && (
                        <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#DC2626] text-white text-[0.6875rem] font-bold flex items-center justify-center tabular-nums shrink-0 leading-none">
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Product Categories section right after Catalog */}
              {idx === 1 && (
                <div className="space-y-1">
                  <div className="px-3 flex items-center justify-between">
                    <p className="text-[0.6875rem] font-medium text-[#64748B]">
                      {tr('Categories', 'ক্যাটাগরিসমূহ')} ({sortedCategories.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => selectTab('categories')}
                      aria-label={tr('Add or manage categories', 'ক্যাটাগরি যোগ বা পরিচালনা করুন')}
                      title={tr('Add category', 'নতুন ক্যাটাগরি যোগ করুন')}
                      className="p-0.5 rounded text-[#64748B] hover:text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {sortedCategories.length === 0 ? (
                    <p className="px-3 py-1.5 text-xs text-[#64748B]">
                      {tr('No categories yet.', 'কোনো ক্যাটাগরি নেই।')}
                    </p>
                  ) : (
                    sortedCategories.map((cat) => {
                      const active = navTab === 'products' && navCategory === cat.slug;
                      const count = productCountByCategory.get(cat.slug) || 0;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => selectCategoryProducts(cat.slug)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1E293B] text-white'
                              : 'text-[#94A3B8] hover:bg-[#1E293B]/60 hover:text-white'
                          }`}
                          title={cat.name}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <SidebarCategoryIcon src={cat.image} alt={cat.name} />
                            <span className="truncate">{cat.name}</span>
                          </span>
                          <span
                            className={`text-[0.6875rem] tabular-nums shrink-0 ${
                              active ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </React.Fragment>
          ))}
        </nav>

        <div className="p-3 border-t border-[#1E293B] space-y-1.5 shrink-0">
          <div className="px-3 py-2">
            <p className="text-xs font-semibold text-white truncate">{user.name}</p>
            <p className="text-[0.6875rem] text-[#94A3B8] truncate">{user.email}</p>
          </div>
          <Link
            href="/"
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#CBD5E1] hover:bg-[#1E293B] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span>{tr('View Storefront', 'স্টোর দেখুন')}</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#FCA5A5] hover:bg-[#7F1D1D]/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{tr('Logout', 'লগআউট')}</span>
          </button>
        </div>
      </aside>

      {/* ==================== RIGHT WORKSPACE ==================== */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#475569] hover:text-[#0F172A] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#64748B]">Admin</span>
              <span className="hidden sm:inline text-[#CBD5E1]">/</span>
              {tab === 'products' && activeCategory && (
                <>
                  <button
                    type="button"
                    onClick={() => selectTab('categories')}
                    className="hidden sm:inline text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  >
                    {tr('Categories', 'ক্যাটাগরি')}
                  </button>
                  <span className="hidden sm:inline text-[#CBD5E1]">/</span>
                </>
              )}
              <h1 className="font-semibold text-[#0F172A] truncate">{currentTabLabel}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle compact />

            <button
              type="button"
              onClick={() => {
                refreshCatalog();
                loadAdminData();
                notify(tr('Refreshed.', 'রিফ্রেশ হয়েছে।'));
              }}
              aria-label={tr('Refresh data', 'তথ্য রিফ্রেশ করুন')}
              className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] cursor-pointer shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {/* Live New Order Notification Bell */}
            <div ref={notifRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={tr(
                  `${newOrderCount} new pending orders`,
                  `${num(newOrderCount)}টি নতুন অর্ডার`
                )}
                className="relative w-9 h-9 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#0F172A] cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {newOrderCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-[#DC2626] text-white text-[0.625rem] font-bold flex items-center justify-center tabular-nums ring-2 ring-white leading-none">
                    {newOrderCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl bg-white border border-[#E2E8F0] shadow-xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#F1F5F9] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      {tr('New Orders', 'নতুন অর্ডার')}
                    </span>
                    <span className="text-xs font-mono text-[#DC2626] font-semibold tabular-nums">
                      {newOrderCount}
                    </span>
                  </div>
                  {pendingOrdersList.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-[#64748B]">
                      {tr('No new pending orders.', 'কোনো নতুন পেন্ডিং অর্ডার নেই।')}
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#F1F5F9]">
                      {pendingOrdersList.map((ord) => (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => {
                            setSelectedOrder(ord);
                            selectTab('orders');
                            setNotifOpen(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[#0F172A]">
                              {ord.orderNumber}
                            </span>
                            <span className="font-mono text-xs font-semibold text-[#166534] tabular-nums">
                              {formatBDT(ord.grandTotal)}
                            </span>
                          </div>
                          <p className="text-xs text-[#475569] mt-0.5 truncate">
                            {ord.delivery.senderName} → {ord.delivery.recipientName}
                          </p>
                          <p className="text-[0.6875rem] text-[#94A3B8] mt-0.5">
                            {formatDate(ord.createdAt)}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#991B1B] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{tr('Logout', 'লগআউট')}</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {showTabSkeleton ? (
            <AdminTabSkeleton kind={skeletonKind} label={tr('Loading…', 'লোড হচ্ছে…')} />
          ) : (
          <>
          {/* ============ OVERVIEW ============ */}
          {tab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: tr('New Orders', 'নতুন অর্ডার'),
                    value: num(newOrderCount),
                    sub: tr('Waiting confirmation', 'কনফার্মের অপেক্ষায়'),
                    accent: newOrderCount > 0 ? 'text-[#DC2626]' : 'text-[#0F172A]',
                  },
                  {
                    label: tr('Total Revenue', 'মোট বিক্রি'),
                    value: formatBDT(overview.stats.totalRevenue),
                    sub: tr(`${overview.stats.totalOrders} total orders`, `মোট ${num(overview.stats.totalOrders)}টি অর্ডার`),
                    accent: 'text-[#0F172A]',
                  },
                  {
                    label: tr('Total Users', 'মোট ইউজার'),
                    value: num(overview.stats.totalCustomers),
                    sub: tr(`${overview.stats.totalAdmins} admin(s)`, `${num(overview.stats.totalAdmins)} জন অ্যাডমিন`),
                    accent: 'text-[#0F172A]',
                  },
                  {
                    label: tr('Products', 'মোট পণ্য'),
                    value: num(overview.stats.totalProducts),
                    sub: tr(`${overview.stats.lowStockCount} low/out of stock`, `${num(overview.stats.lowStockCount)}টি স্টক কম`),
                    accent: overview.stats.lowStockCount > 0 ? 'text-[#D97706]' : 'text-[#0F172A]',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white border border-[#E2E8F0] rounded-xl p-5"
                  >
                    <p className="text-xs font-medium text-[#64748B]">{kpi.label}</p>
                    <p className={`mt-1.5 text-2xl sm:text-3xl font-semibold tabular-nums ${kpi.accent}`}>
                      {kpi.value}
                    </p>
                    <p className="mt-1 text-xs text-[#94A3B8]">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-8 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#0F172A]">
                      {tr('Recent Orders', 'সাম্প্রতিক অর্ডার')}
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectTab('orders')}
                      className="text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
                    >
                      {tr('View all', 'সব দেখুন')} →
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-[#64748B] bg-[#F8FAFC] border-b border-[#E2E8F0]">
                        <tr>
                          <th className="py-2.5 px-4">{tr('Order', 'অর্ডার')}</th>
                          <th className="py-2.5 px-3">{tr('Customer', 'কাস্টমার')}</th>
                          <th className="py-2.5 px-3 text-right">{tr('Total', 'মোট')}</th>
                          <th className="py-2.5 px-4">{tr('Status', 'অবস্থা')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {overview.recentOrders.map((ord) => (
                          <tr
                            key={ord.id}
                            onClick={() => {
                              setSelectedOrder(ord);
                              selectTab('orders');
                            }}
                            className="hover:bg-[#F8FAFC] cursor-pointer"
                          >
                            <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#0F172A]">
                              {ord.orderNumber}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-[#475569]">
                              {ord.delivery.senderName}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                              {formatBDT(ord.grandTotal)}
                            </td>
                            <td className="py-2.5 px-4">
                              <span
                                className={`text-xs font-medium ${
                                  ord.status === 'Pending'
                                    ? 'text-[#DC2626]'
                                    : ord.status === 'Cancelled'
                                    ? 'text-[#64748B]'
                                    : 'text-[#166534]'
                                }`}
                              >
                                {statusLabel(ord.status)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="xl:col-span-4 space-y-5">
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    {tr('Quick Actions', 'দ্রুত অ্যাকশন')}
                  </h2>
                  <div className="space-y-2">
                    {[
                      { label: tr('Add New Product', 'নতুন পণ্য যোগ করুন'), target: 'products' as AdminTab },
                      { label: tr('Manage Users & Admins', 'ইউজার ও অ্যাডমিন পরিচালনা'), target: 'users' as AdminTab },
                      { label: tr('Review Pending Orders', 'নতুন অর্ডার দেখুন'), target: 'orders' as AdminTab },
                      { label: tr('Add Ready-Made Box', 'রেডি-মেড বক্স যোগ করুন'), target: 'ready-made' as AdminTab },
                      { label: tr('Edit Boxes & Wraps', 'বক্স ও র‍্যাপ পরিবর্তন'), target: 'boxes' as AdminTab },
                    ].map((a) => (
                      <button
                        key={a.label}
                        type="button"
                        onClick={() => selectTab(a.target)}
                        className="w-full text-left px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#0F172A] hover:bg-[#F8FAFC] text-sm font-medium text-[#0F172A] transition-colors cursor-pointer"
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                {overview.lowStockProducts.length > 0 && (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#0F172A]">
                        {tr('Low / Out of Stock', 'স্টক কম / শেষ')}
                      </h2>
                      <button
                        type="button"
                        onClick={() => selectTab('products')}
                        className="text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
                      >
                        {tr('Manage', 'পরিচালনা')} →
                      </button>
                    </div>
                    <ul className="divide-y divide-[#F1F5F9]">
                      {overview.lowStockProducts.slice(0, 8).map((p) => (
                        <li key={p.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                          <span className="font-medium text-[#0F172A] truncate">{p.name}</span>
                          <span
                            className={`shrink-0 font-semibold tabular-nums ${
                              p.stock > 0 ? 'text-[#D97706]' : 'text-[#DC2626]'
                            }`}
                          >
                            {p.stock > 0 ? tr(`${p.stock} left`, `${num(p.stock)}টি বাকি`) : tr('Out', 'শেষ')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                </div>
              </div>
            </div>
          )}

          {/* ============ ORDERS ============ */}
          {tab === 'orders' && (
            <div className="space-y-4">
              {/* Filter & Search Toolbar */}
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', ...ORDER_STATUSES] as const).map(
                    (f) => {
                      const count =
                        f === 'all' ? orders.length : orders.filter((o) => o.status === f).length;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setOrderFilter(f)}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                            orderFilter === f
                              ? 'bg-[#0F172A] text-white'
                              : 'text-[#475569] hover:bg-[#F1F5F9]'
                          }`}
                        >
                          {f === 'all' ? tr('All', 'সব') : statusLabel(f)}
                          <span className="ml-1 opacity-75 tabular-nums">({count})</span>
                        </button>
                      );
                    }
                  )}
                </div>

                <div className="relative w-full lg:w-72 shrink-0">
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder={tr(
                      'Search order #, name, phone…',
                      'অর্ডার নম্বর, নাম বা ফোন খুঁজুন…'
                    )}
                    className="w-full pl-9 pr-3 py-2 text-xs text-[#0F172A] bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* Order List Table */}
                <div className="xl:col-span-6 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-[#64748B] bg-[#F8FAFC] border-b border-[#E2E8F0]">
                        <tr>
                          <th className="py-2.5 px-3.5">{tr('Order', 'অর্ডার')}</th>
                          <th className="py-2.5 px-3">{tr('Customer / Recipient', 'কাস্টমার / প্রাপক')}</th>
                          <th className="py-2.5 px-3 text-right">{tr('Total', 'মোট')}</th>
                          <th className="py-2.5 px-3.5">{tr('Status', 'অবস্থা')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {filteredOrders.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-10 text-center text-sm text-[#64748B]">
                              {tr('No orders match your filter.', 'এই ফিল্টারে কোনো অর্ডার নেই।')}
                            </td>
                          </tr>
                        ) : (
                          filteredOrders.map((ord) => {
                            const unitQty = ord.items.reduce((s, it) => s + it.quantity, 0);
                            return (
                              <tr
                                key={ord.id}
                                onClick={() => setSelectedOrder(ord)}
                                className={`cursor-pointer transition-colors hover:bg-[#F8FAFC] ${
                                  selectedOrder?.id === ord.id ? 'bg-[#EFF6FF]' : ''
                                }`}
                              >
                                <td className="py-3 px-3.5 align-top">
                                  <p className="font-mono text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                                    {ord.orderNumber}
                                  </p>
                                  <p className="text-[0.6875rem] text-[#64748B] mt-0.5 whitespace-nowrap">
                                    {formatDate(ord.createdAt)}
                                  </p>
                                  <p className="text-[0.6875rem] text-[#94A3B8] mt-0.5">
                                    {ord.paymentMethod.toUpperCase()} · {unitQty}{' '}
                                    {tr(unitQty === 1 ? 'item' : 'items', 'টি')}
                                  </p>
                                </td>
                                <td className="py-3 px-3 align-top">
                                  <p className="text-xs font-semibold text-[#0F172A]">
                                    {ord.delivery.senderName}
                                  </p>
                                  <p className="text-[0.6875rem] text-[#475569] mt-0.5">
                                    → {ord.delivery.recipientName}
                                  </p>
                                  <p className="text-[0.6875rem] text-[#94A3B8] tabular-nums">
                                    {ord.delivery.recipientPhone}
                                  </p>
                                </td>
                                <td className="py-3 px-3 text-right align-top font-mono text-xs font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                                  {formatBDT(ord.grandTotal)}
                                </td>
                                <td className="py-3 px-3.5 align-top">
                                  <select
                                    value={ord.status}
                                    disabled={updatingOrderId !== null}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) =>
                                      void handleOrderStatus(ord.id, e.target.value as OrderStatus)
                                    }
                                    aria-label={tr(`Status for ${ord.orderNumber}`, `${ord.orderNumber}-এর স্ট্যাটাস`)}
                                    className="text-xs border border-[#CBD5E1] rounded-md px-2 py-1 bg-white text-[#0F172A] disabled:opacity-60"
                                  >
                                    {ORDER_STATUSES.map((s) => (
                                      <option key={s} value={s}>
                                        {statusLabel(s)}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Full Order Detail Panel */}
                <div className="xl:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5">
                  {!selectedOrder ? (
                    <p className="text-sm text-[#64748B] py-8 text-center">
                      {tr(
                        'Select an order from the list to view full items, card notes, delivery details, and payment summary.',
                        'সব পণ্য, মেসেজ কার্ড, ডেলিভারি ঠিকানা ও পেমেন্টের হিসাব দেখতে তালিকা থেকে একটি অর্ডার নির্বাচন করুন।'
                      )}
                    </p>
                  ) : (
                    <OrderDetailCard
                      order={selectedOrder}
                      catalog={catalog}
                      variant="admin"
                      headerActions={
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          {selectedOrder.status === 'Pending' && (
                            <button
                              type="button"
                              disabled={updatingOrderId !== null}
                              onClick={() => void handleOrderStatus(selectedOrder.id, 'Confirmed')}
                              className="flex-1 py-2.5 px-4 rounded-lg bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              {tr('Confirm Order', 'অর্ডার কনফার্ম করুন')}
                            </button>
                          )}
                          <label className="flex items-center gap-2 text-xs text-[#475569] shrink-0">
                            <span className="font-medium">{tr('Update status:', 'স্ট্যাটাস:')}</span>
                            <select
                              value={selectedOrder.status}
                              disabled={updatingOrderId !== null}
                              onChange={(e) =>
                                void handleOrderStatus(selectedOrder.id, e.target.value as OrderStatus)
                              }
                              className="text-xs font-medium border border-[#CBD5E1] rounded-lg px-2.5 py-2 bg-white text-[#0F172A] disabled:opacity-60"
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {statusLabel(s)}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      }
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============ USERS & ROLES ============ */}
          {tab === 'users' && overview && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="p-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#0F172A]">
                      {tr('All Users & Admin Access', 'সব ইউজার ও অ্যাডমিন অ্যাক্সেস')}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      {tr(
                        'Promote any user to admin or revoke admin access anytime.',
                        'যেকোনো ইউজারকে অ্যাডমিন বানান অথবা অ্যাডমিন অ্যাক্সেস তুলে নিন।'
                      )}
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder={tr('Search users…', 'ইউজার খুঁজুন…')}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-[#64748B] bg-[#F8FAFC] border-b border-[#E2E8F0]">
                      <tr>
                        <th className="py-2.5 px-4">{tr('User', 'ইউজার')}</th>
                        <th className="py-2.5 px-3">{tr('Contact', 'ইমেইল / ফোন')}</th>
                        <th className="py-2.5 px-3">{tr('Method', 'লগইন ধরন')}</th>
                        <th className="py-2.5 px-3 text-right">{tr('Orders', 'অর্ডার')}</th>
                        <th className="py-2.5 px-3">{tr('Role', 'রোল')}</th>
                        <th className="py-2.5 px-4 text-right">{tr('Action', 'অ্যাকশন')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {filteredUsers.map((u) => {
                        const isSelf = u.id === user.id;
                        const cleanEmail = isSyntheticPhoneEmail(u.email) ? '' : u.email;
                        return (
                          <tr key={u.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-3 px-4">
                              <p className="font-medium text-[#0F172A]">{u.name}</p>
                              <p className="text-[0.6875rem] text-[#94A3B8]">
                                {formatDate(u.createdAt)}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-xs text-[#475569]">
                              {cleanEmail && <p>{cleanEmail}</p>}
                              {u.phone && <p className="tabular-nums">{u.phone}</p>}
                            </td>
                            <td className="py-3 px-3 text-xs capitalize text-[#64748B]">
                              {u.authProvider || 'email'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                              {orderCountByUserId.get(u.id) || 0}
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-medium ${
                                  u.role === 'admin' ? 'text-[#1D4ED8]' : 'text-[#475569]'
                                }`}
                              >
                                {u.role === 'admin' ? (
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                ) : (
                                  <Shield className="w-3.5 h-3.5 text-[#94A3B8]" />
                                )}
                                {u.role === 'admin' ? tr('Admin', 'অ্যাডমিন') : tr('User', 'ইউজার')}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              {isSelf ? (
                                <span className="text-xs text-[#94A3B8]">
                                  {tr('You', 'আপনি')}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserRole(u)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                    u.role === 'admin'
                                      ? 'bg-[#FEE2E2] text-[#991B1B] hover:bg-[#FECACA]'
                                      : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
                                  }`}
                                >
                                  {u.role === 'admin'
                                    ? tr('Remove Admin', 'অ্যাডমিন সরান')
                                    : tr('Make Admin', 'অ্যাডমিন বানান')}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {tab === 'messages' && overview && (
            <SupportInbox messages={overview.messages} onChanged={loadAdminData} notify={notify} tr={tr} />
          )}

          {/* ============ FULL CATALOG CRUD PANELS ============ */}
          {tab === 'products' && (
            <ProductsPanel
              catalog={catalog}
              refreshCatalog={refreshCatalog}
              notify={notify}
              tr={tr}
              selectedCategorySlug={selectedCategorySlug}
              onManageCategories={() => selectTab('categories')}
            />
          )}
          {tab === 'ready-made' && (
            <ReadyMadePanel
              catalog={catalog}
              refreshCatalog={refreshCatalog}
              notify={notify}
              tr={tr}
            />
          )}
          {tab === 'boxes' && (
            <BoxesPanel
              catalog={catalog}
              refreshCatalog={refreshCatalog}
              notify={notify}
              tr={tr}
            />
          )}
          {tab === 'papers' && (
            <PapersPanel
              catalog={catalog}
              refreshCatalog={refreshCatalog}
              notify={notify}
              tr={tr}
            />
          )}
          {tab === 'ribbons' && (
            <RibbonsPanel
              catalog={catalog}
              refreshCatalog={refreshCatalog}
              notify={notify}
              tr={tr}
            />
          )}
          {tab === 'cards' && (
            <CardDesignsPanel
              catalog={catalog}
              refreshCatalog={refreshCatalog}
              notify={notify}
              tr={tr}
            />
          )}
          {tab === 'categories' && (
            <CategoriesPanel
              catalog={catalog}
              refreshCatalog={refreshCatalog}
              notify={notify}
              tr={tr}
              productCounts={productCountByCategory}
              onManageProducts={selectCategoryProducts}
              onOpenTab={selectTab}
            />
          )}
          {tab === 'coupons' && (
            <CouponsPanel
              coupons={overview?.coupons ?? []}
              onDataChanged={loadAdminData}
              notify={notify}
              tr={tr}
            />
          )}
          {tab === 'capacity' && (
            <CapacityManagementPanel
              catalog={catalog}
              onCatalogUpdated={refreshCatalog}
              notify={notify}
            />
          )}

          {/* ============ SETTINGS ============ */}
          {tab === 'settings' && deliveryDraft && settingsDraft && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <h2 className="text-base font-semibold text-[#0F172A]">
                  {tr('Delivery Charges', 'ডেলিভারি চার্জ')}
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      {tr('Inside Dhaka (৳)', 'ঢাকার ভেতরে (৳)')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={deliveryDraft.insideDhakaCharge}
                      onChange={(e) => patchDelivery({ insideDhakaCharge: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      {tr('Outside Dhaka (৳)', 'ঢাকার বাইরে (৳)')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={deliveryDraft.outsideDhakaCharge}
                      onChange={(e) => patchDelivery({ outsideDhakaCharge: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    {tr('Free Dhaka Delivery Threshold (৳)', 'ফ্রি ডেলিভারি সীমা (৳)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={deliveryDraft.freeDeliveryThreshold}
                    onChange={(e) => patchDelivery({ freeDeliveryThreshold: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      {tr('Estimated time — Inside Dhaka', 'আনুমানিক সময় — ঢাকার ভেতরে')}
                    </label>
                    <input
                      value={deliveryDraft.estimatedInsideDhaka ?? ''}
                      maxLength={120}
                      onChange={(e) => patchDelivery({ estimatedInsideDhaka: e.target.value })}
                      placeholder={tr('e.g. 1–2 days', 'যেমন: ১–২ দিন')}
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      {tr('Estimated time — Outside Dhaka', 'আনুমানিক সময় — ঢাকার বাইরে')}
                    </label>
                    <input
                      value={deliveryDraft.estimatedOutsideDhaka ?? ''}
                      maxLength={120}
                      onChange={(e) => patchDelivery({ estimatedOutsideDhaka: e.target.value })}
                      placeholder={tr('e.g. 3–5 days', 'যেমন: ৩–৫ দিন')}
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingDelivery}
                  onClick={() => void handleSaveDelivery()}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {savingDelivery
                    ? tr('Saving…', 'সেভ হচ্ছে…')
                    : tr('Save Delivery Settings', 'সেভ করুন')}
                </button>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <h2 className="text-base font-semibold text-[#0F172A]">
                  {tr('Store Settings', 'স্টোর সেটিংস')}
                </h2>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    {tr('Store Name', 'স্টোরের নাম')}
                  </label>
                  <input
                    value={settingsDraft.storeName}
                    maxLength={120}
                    onChange={(e) => patchSettings({ storeName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    {tr('Tagline', 'ট্যাগলাইন')}
                  </label>
                  <input
                    value={settingsDraft.tagline ?? ''}
                    maxLength={240}
                    onChange={(e) => patchSettings({ tagline: e.target.value })}
                    placeholder={tr('e.g. Every Gift, Your Way.', 'যেমন: প্রতিটি উপহার, আপনার মতো করে।')}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      {tr('Contact Phone', 'যোগাযোগের ফোন')}
                    </label>
                    <input
                      type="tel"
                      value={settingsDraft.contactPhone ?? ''}
                      maxLength={40}
                      onChange={(e) => patchSettings({ contactPhone: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      {tr('Contact Email', 'যোগাযোগের ইমেইল')}
                    </label>
                    <input
                      type="email"
                      value={settingsDraft.contactEmail ?? ''}
                      maxLength={160}
                      onChange={(e) => patchSettings({ contactEmail: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    {tr('Address', 'ঠিকানা')}
                  </label>
                  <input
                    value={settingsDraft.address ?? ''}
                    maxLength={300}
                    onChange={(e) => patchSettings({ address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    {tr('Announcement Bar Text', 'অ্যানাউন্সমেন্ট বার লেখা')}
                  </label>
                  <input
                    value={settingsDraft.announcementBar}
                    maxLength={240}
                    onChange={(e) => patchSettings({ announcementBar: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                  <label className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(settingsDraft.showAnnouncement)}
                      onChange={(e) => patchSettings({ showAnnouncement: e.target.checked })}
                      className="rounded border-[#CBD5E1]"
                    />
                    <span>{tr('Show announcement bar on the store', 'স্টোরে অ্যানাউন্সমেন্ট বার দেখান')}</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      {tr('Basic Card (৳)', 'বেসিক কার্ড (৳)')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.basicCardPrice}
                      onChange={(e) => patchSettings({ basicCardPrice: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      {tr('Premium Card (৳)', 'প্রিমিয়াম কার্ড (৳)')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.premiumCardPrice}
                      onChange={(e) => patchSettings({ premiumCardPrice: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      {tr('Custom Card (৳)', 'কাস্টম কার্ড (৳)')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.customCardPrice ?? 0}
                      onChange={(e) => patchSettings({ customCardPrice: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg tabular-nums"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => void handleSaveSettings()}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {savingSettings
                    ? tr('Saving…', 'সেভ হচ্ছে…')
                    : tr('Save Store Settings', 'সেভ করুন')}
                </button>
              </div>
            </div>
          )}
          </>
          )}
        </main>
      </div>
    </div>
  );
}
