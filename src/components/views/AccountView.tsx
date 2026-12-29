'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  LayoutDashboard,
  LifeBuoy,
  Link2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  ShieldAlert,
  Trash2,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { api } from '@/lib/api';
import { compressAvatarFile, getDisplayEmail, isValidAvatarUrl } from '@/lib/avatar';
import { formatFullDeliveryAddress } from '@/lib/bdLocations';
import { calculateGiftBoxPrice, formatDate } from '@/lib/format';
import { AuthPanel } from '@/components/auth/AuthPanel';
import { AuthShowcase } from '@/components/auth/AuthShowcase';
import { OrderDetailCard } from '@/components/orders/OrderDetailCard';
import { MyMessages } from '@/components/support/MyMessages';
import { UserAvatar } from '@/components/UserAvatar';
import type { DeliveryInfo, Order, SavedAddress } from '@/types';
import { Button, IconButton, Input, PageLoader, PriceText } from '@/components/ui';
import { NOTIFICATIONS_EVENT, type NotificationsEvent } from '@/lib/notificationText';
import { confirmDialog } from '@/components/ui/ConfirmDialog';

const LazyLocationSelector = dynamic(
  () =>
    import('@/components/checkout/BangladeshLocationSelector').then(
      (mod) => mod.BangladeshLocationSelector
    ),
  {
    ssr: false,
    loading: () => <LocationPickerLoading />,
  }
);

function LocationPickerLoading() {
  const { tr } = useLanguage();
  return (
    <div className="p-3 rounded-xl bg-[#FAF6F2] border border-[#E7DDD5] text-xs text-[#6F6561]">
      {tr('Loading address options…', 'ঠিকানার তালিকা লোড হচ্ছে…')}
    </div>
  );
}

type AccountTab = 'profile' | 'orders' | 'messages' | 'wishlist' | 'saved';
const ACCOUNT_TABS: AccountTab[] = ['profile', 'orders', 'messages', 'wishlist', 'saved'];

function addressToDeliveryDraft(addr: SavedAddress | null | undefined, name: string, phone: string): DeliveryInfo {
  return {
    senderName: name,
    senderPhone: phone,
    recipientName: name,
    recipientPhone: phone,
    recipientAddress: addr?.recipientAddress || '',
    division: addr?.division || '',
    district: addr?.district || '',
    areaType: addr?.areaType,
    cityCorporation: addr?.cityCorporation || '',
    thana: addr?.thana || '',
    union: addr?.union || '',
    ward: addr?.ward || '',
    area: addr?.area || '',
    postalCode: addr?.postalCode || '',
    deliveryDate: '',
    instructions: '',
    zone: addr?.zone || 'inside-dhaka',
  };
}

function deliveryDraftToAddress(draft: DeliveryInfo): SavedAddress {
  return {
    division: draft.division.trim(),
    district: draft.district.trim(),
    areaType: draft.areaType,
    cityCorporation: draft.cityCorporation?.trim() || '',
    thana: draft.thana?.trim() || '',
    union: draft.union?.trim() || '',
    ward: draft.ward?.trim() || '',
    area: draft.area.trim(),
    postalCode: draft.postalCode.trim(),
    recipientAddress: draft.recipientAddress.trim(),
    zone: draft.zone,
  };
}

export function AccountView() {
  const {
    user,
    catalog,
    logout,
    updateProfile,
    updateSavedBoxes,
    navigate,
    loadConfigIntoBuilder,
    notify,
    wishlistIds,
    toggleWishlist,
    addProductToCart,
    authReady,
  } = useStore();
  const { tr, num, statusLabel } = useLanguage();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';

  // /account?tab=messages opens a tab directly (used after sending a support message)
  const tabParam = searchParams.get('tab') as AccountTab | null;
  const [activeTab, setActiveTab] = useState<AccountTab>(
    tabParam && ACCOUNT_TABS.includes(tabParam) ? tabParam : 'profile'
  );
  // A notification link (/account?tab=orders) while already on this page switches the tab too.
  useEffect(() => {
    if (tabParam && ACCOUNT_TABS.includes(tabParam)) setActiveTab(tabParam);
  }, [tabParam]);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Inline editors
  const [editingPhoto, setEditingPhoto] = useState(false);
  const [photoUrlDraft, setPhotoUrlDraft] = useState('');
  const [savingPhoto, setSavingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [profileDraft, setProfileDraft] = useState({ name: '', email: '', phone: '' });

  const [editingLocation, setEditingLocation] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [locationDraft, setLocationDraft] = useState<DeliveryInfo>(() =>
    addressToDeliveryDraft(null, '', '')
  );

  // Load orders once per signed-in account (not again after every profile edit)
  const userId = user?.id;
  useEffect(() => {
    let cancelled = false;
    if (userId) {
      setOrdersLoading(true);
      api
        .myOrders()
        .then((list) => {
          if (cancelled) return;
          setOrders(list);
          setExpandedOrderId((prev) =>
            prev && list.some((o) => o.id === prev) ? prev : list[0]?.id || null
          );
        })
        .catch(() => {
          if (!cancelled) setOrders([]);
        })
        .finally(() => {
          if (!cancelled) setOrdersLoading(false);
        });
    } else {
      setOrders([]);
      setExpandedOrderId(null);
    }
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Live: when an order of ours changes status, reload the list quietly (no loader).
  useEffect(() => {
    if (!userId) return;
    const onNotifications = (e: Event) => {
      const fresh = (e as NotificationsEvent).detail;
      if (!fresh.some((n) => n.type === 'order_status')) return;
      api
        .myOrders()
        .then(setOrders)
        .catch(() => {});
    };
    window.addEventListener(NOTIFICATIONS_EVENT, onNotifications);
    return () => window.removeEventListener(NOTIFICATIONS_EVENT, onNotifications);
  }, [userId]);

  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);

  const handleCancelOrder = async (ord: Order) => {
    const ok = await confirmDialog({
      variant: 'danger',
      title: tr('Cancel this order?', 'অর্ডারটি বাতিল করবেন?'),
      message: tr(
        `Order ${ord.orderNumber} will be cancelled. This cannot be undone.`,
        `${ord.orderNumber} অর্ডারটি বাতিল হয়ে যাবে। বাতিল করলে আর ফেরানো যাবে না।`
      ),
      confirmLabel: tr('Cancel order', 'অর্ডার বাতিল করুন'),
      cancelLabel: tr('Keep order', 'অর্ডার রাখুন'),
    });
    if (!ok) return;
    setCancellingOrderId(ord.id);
    try {
      const updated = await api.cancelOrder(ord.id, 'Cancelled by customer');
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)));
      notify(tr('Your order was cancelled.', 'আপনার অর্ডার বাতিল হয়েছে।'), 'success');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : tr('Could not cancel the order. Please try again.', 'অর্ডার বাতিল করা যায়নি। আবার চেষ্টা করুন।'),
        'error'
      );
    } finally {
      setCancellingOrderId(null);
    }
  };

  const wishlistProducts = useMemo(
    () =>
      wishlistIds
        .map((id) => catalog?.products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [wishlistIds, catalog]
  );

  const displayEmail = useMemo(() => getDisplayEmail(user?.email), [user?.email]);
  const emailLocked = Boolean(displayEmail);
  const phoneLocked = Boolean(user?.phone && user.phone.trim());

  const formattedSavedAddress = useMemo(() => {
    if (!user?.defaultAddress) return '';
    return formatFullDeliveryAddress(
      addressToDeliveryDraft(user.defaultAddress, user.name, user.phone)
    );
  }, [user?.defaultAddress, user?.name, user?.phone]);

  const openPhotoEditor = () => {
    if (!user) return;
    setPhotoUrlDraft(user.avatarUrl && !user.avatarUrl.startsWith('data:') ? user.avatarUrl : '');
    setEditingPhoto((prev) => !prev);
  };

  const handleUploadAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSavingPhoto(true);
    try {
      const compressed = await compressAvatarFile(file, 256);
      await updateProfile({ avatarUrl: compressed });
      setEditingPhoto(false);
      notify(tr('Profile photo updated.', 'প্রোফাইল ছবি আপডেট হয়েছে।'), 'success');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : tr('Could not upload the photo. Please try again.', 'ছবি আপলোড হয়নি। আবার চেষ্টা করুন।'),
        'error'
      );
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleSavePhotoUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = photoUrlDraft.trim();
    if (!clean || !isValidAvatarUrl(clean)) {
      notify(
        tr('Please paste a valid image link (starting with https:// or /).', 'সঠিক ছবির লিংক দিন (https:// বা / দিয়ে শুরু)।'),
        'error'
      );
      return;
    }
    setSavingPhoto(true);
    try {
      await updateProfile({ avatarUrl: clean });
      setEditingPhoto(false);
      notify(tr('Profile photo updated.', 'প্রোফাইল ছবি আপডেট হয়েছে।'), 'success');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : tr('Could not save the photo. Please try again.', 'ছবি সেভ হয়নি। আবার চেষ্টা করুন।'),
        'error'
      );
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    setSavingPhoto(true);
    try {
      await updateProfile({ avatarUrl: null });
      setPhotoUrlDraft('');
      setEditingPhoto(false);
      notify(tr('Profile photo removed.', 'প্রোফাইল ছবি সরানো হয়েছে।'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : tr('Could not remove the photo. Please try again.', 'ছবি সরানো যায়নি। আবার চেষ্টা করুন।'), 'error');
    } finally {
      setSavingPhoto(false);
    }
  };

  const startEditProfile = () => {
    if (!user) return;
    setProfileErr(null);
    setProfileDraft({
      name: user.name || '',
      email: displayEmail,
      phone: user.phone || '',
    });
    setEditingProfile(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileErr(null);
    setSavingProfile(true);
    try {
      const payload: { name?: string; email?: string; phone?: string } = {
        name: profileDraft.name.trim(),
      };
      if (!phoneLocked && profileDraft.phone.trim()) {
        payload.phone = profileDraft.phone.trim();
      }
      if (!emailLocked && profileDraft.email.trim()) {
        payload.email = profileDraft.email.trim();
      }
      await updateProfile(payload);
      setEditingProfile(false);
      notify(tr('Profile details saved.', 'প্রোফাইল তথ্য সেভ হয়েছে।'), 'success');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : tr('Could not save your details. Please try again.', 'তথ্য সেভ হয়নি। আবার চেষ্টা করুন।'));
    } finally {
      setSavingProfile(false);
    }
  };

  const startEditLocation = () => {
    if (!user) return;
    setLocationDraft(addressToDeliveryDraft(user.defaultAddress, user.name, user.phone));
    setEditingLocation(true);
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const addr = deliveryDraftToAddress(locationDraft);
    if (!addr.division || !addr.district || !addr.recipientAddress) {
      notify(
        tr(
          'Please choose the division and district, and write the full address.',
          'বিভাগ ও জেলা বেছে নিন এবং পূর্ণ ঠিকানা লিখুন।'
        ),
        'error'
      );
      return;
    }
    setSavingLocation(true);
    try {
      await updateProfile({ defaultAddress: addr });
      setEditingLocation(false);
      notify(tr('Address saved.', 'ঠিকানা সেভ হয়েছে।'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : tr('Could not save the address. Please try again.', 'ঠিকানা সেভ হয়নি। আবার চেষ্টা করুন।'), 'error');
    } finally {
      setSavingLocation(false);
    }
  };

  const handleClearLocation = async () => {
    setSavingLocation(true);
    try {
      await updateProfile({ defaultAddress: null });
      setEditingLocation(false);
      notify(tr('Saved address removed.', 'সেভ করা ঠিকানা সরানো হয়েছে।'));
    } catch (err) {
      notify(err instanceof Error ? err.message : tr('Could not remove the address. Please try again.', 'ঠিকানা সরানো যায়নি। আবার চেষ্টা করুন।'), 'error');
    } finally {
      setSavingLocation(false);
    }
  };

  const handleDeleteSaved = async (boxId: string) => {
    if (!user) return;
    const next = (user.savedBoxes || []).filter((b) => b.id !== boxId);
    try {
      await updateSavedBoxes(next);
      notify(tr('Saved box removed.', 'সেভ করা বক্স সরানো হয়েছে।'));
    } catch (err) {
      notify(err instanceof Error ? err.message : tr('Could not remove the box.', 'বক্সটি সরানো যায়নি।'), 'error');
    }
  };

  // Wait for Firebase to restore the session, so signed-in users don't see the login form flash
  if (!authReady) return <PageLoader />;

  if (!user) {
    return (
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-10 lg:py-14">
        <div className="grid lg:grid-cols-2 gap-6 lg:gap-10 items-stretch">
          <div className="hidden lg:block">
            <AuthShowcase storeName={catalog?.settings.storeName || ''} />
          </div>
          <div className="w-full max-w-md mx-auto lg:max-w-none lg:flex lg:items-center">
            <AuthPanel
              className="w-full"
              initialMode={initialMode}
              onSuccess={(logged) => {
                if (logged.role === 'admin') navigate('admin');
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  const providerLabel =
    user.authProvider === 'google'
      ? tr('Google Account', 'গুগল অ্যাকাউন্ট')
      : user.authProvider === 'phone'
      ? tr('Mobile number', 'মোবাইল নম্বর')
      : tr('Email', 'ইমেইল');

  const savedBoxes = user.savedBoxes || [];

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-3.5 sm:space-y-5">
      {/* Compact Profile Hero Card */}
      <section className="bg-white border border-[#E7DDD5] rounded-2xl p-3.5 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="relative shrink-0">
              <UserAvatar
                name={user.name}
                avatarUrl={user.avatarUrl}
                size="lg"
                className="sm:w-20 sm:h-20 sm:text-2xl ring-2 ring-[#F4EDE7]"
              />
              <button
                type="button"
                onClick={openPhotoEditor}
                aria-label={tr('Change profile picture', 'প্রোফাইল ছবি পরিবর্তন করুন')}
                className="absolute -bottom-0.5 -right-0.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#231F20] hover:bg-[#B86B77] text-white ring-2 ring-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#231F20] truncate">
                  {user.name}
                </h1>
                <span className="text-[0.6875rem] font-medium text-[#8A756E]">{providerLabel}</span>
              </div>

              {displayEmail && (
                <p className="flex items-center gap-1.5 text-xs sm:text-sm text-[#5A514D] truncate">
                  <Mail className="w-3.5 h-3.5 text-[#B86B77] shrink-0" />
                  <span className="truncate">{displayEmail}</span>
                </p>
              )}

              {user.phone && (
                <p className="flex items-center gap-1.5 text-xs sm:text-sm text-[#5A514D] tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#B86B77] shrink-0" />
                  <span>{user.phone}</span>
                </p>
              )}

              {formattedSavedAddress && (
                <p className="flex items-center gap-1.5 text-xs text-[#6F6561] line-clamp-1">
                  <MapPin className="w-3.5 h-3.5 text-[#B86B77] shrink-0" />
                  <span className="truncate">{formattedSavedAddress}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={openPhotoEditor}
              leftIcon={<Camera className="w-3.5 h-3.5" />}
            >
              {tr('Photo', 'ছবি')}
            </Button>
            {user.role === 'admin' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('admin')}
                leftIcon={<LayoutDashboard className="w-3.5 h-3.5" />}
              >
                {tr('Dashboard', 'ড্যাশবোর্ড')}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if (await logout()) navigate('home');
              }}
              leftIcon={<LogOut className="w-3.5 h-3.5" />}
              className="text-[#9E3D47] border-[#EBC7CC] hover:bg-[#FDF2F3] hover:border-[#9E3D47]"
            >
              {tr('Sign Out', 'সাইন আউট')}
            </Button>
          </div>
        </div>

        {/* Inline Profile Photo Changer */}
        {editingPhoto && (
          <div className="pt-3 border-t border-[#F0E8E1] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#231F20]">
                {tr('Change Profile Picture', 'প্রোফাইল ছবি পরিবর্তন করুন')}
              </p>
              <button
                type="button"
                onClick={() => setEditingPhoto(false)}
                className="p-1 text-[#6F6561] hover:text-[#231F20] cursor-pointer"
                aria-label={tr('Close photo editor', 'বন্ধ করুন')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleUploadAvatarFile}
                className="hidden"
              />
              <Button
                type="button"
                variant="dark"
                size="sm"
                disabled={savingPhoto}
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<Upload className="w-3.5 h-3.5" />}
              >
                {savingPhoto
                  ? tr('Updating…', 'আপডেট হচ্ছে…')
                  : tr('Upload a Photo', 'ছবি আপলোড করুন')}
              </Button>

              {user.avatarUrl && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={savingPhoto}
                  onClick={handleRemovePhoto}
                  leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  className="text-[#9E3D47] border-[#EBC7CC] hover:bg-[#FDF2F3]"
                >
                  {tr('Remove Photo', 'ছবি সরান')}
                </Button>
              )}
            </div>

            <form onSubmit={handleSavePhotoUrl} className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 min-w-0">
                <Link2 className="w-3.5 h-3.5 text-[#8A756E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="url"
                  value={photoUrlDraft}
                  onChange={(e) => setPhotoUrlDraft(e.target.value)}
                  placeholder={tr('Or paste an image link (https://...)', 'অথবা ছবির লিংক দিন (https://...)')}
                  className="pl-8 py-2 text-xs sm:text-sm"
                />
              </div>
              <Button type="submit" variant="primary" size="sm" disabled={savingPhoto || !photoUrlDraft.trim()}>
                {tr('Save Link', 'লিংক সেভ করুন')}
              </Button>
            </form>
          </div>
        )}
      </section>

      {/* Compact Section Tabs */}
      <div className="flex sm:grid sm:grid-cols-5 gap-1 p-1 rounded-xl bg-[#F4EDE7] border border-[#E7DDD5] overflow-x-auto touch-scroll-x">
        {(
          [
            { key: 'profile', label: tr('Profile', 'প্রোফাইল') },
            { key: 'orders', label: tr(`Orders (${orders.length})`, `অর্ডার (${num(orders.length)})`) },
            { key: 'messages', label: tr('Messages', 'বার্তা') },
            {
              key: 'wishlist',
              label: tr(`Wishlist (${wishlistProducts.length})`, `উইশলিস্ট (${num(wishlistProducts.length)})`),
            },
            { key: 'saved', label: tr(`Saved (${savedBoxes.length})`, `সেভ করা (${num(savedBoxes.length)})`) },
          ] as Array<{ key: AccountTab; label: string }>
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setActiveTab(item.key)}
            className={`shrink-0 sm:shrink py-2 px-3 sm:px-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap sm:truncate ${
              activeTab === item.key
                ? 'bg-white text-[#231F20] shadow-xs'
                : 'text-[#6F6561] hover:text-[#231F20]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* PROFILE & LOCATION TAB */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
          {/* Personal Information Card */}
          <section className="lg:col-span-5 bg-white border border-[#E7DDD5] rounded-2xl p-3.5 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F0E8E1]">
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#231F20] flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-[#B86B77]" />
                <span>{tr('Personal Details', 'ব্যক্তিগত তথ্য')}</span>
              </h2>
              {!editingProfile && (
                <button
                  type="button"
                  onClick={startEditProfile}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B86B77] hover:text-[#231F20] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{tr('Edit', 'এডিট')}</span>
                </button>
              )}
            </div>

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-2.5">
                {profileErr && (
                  <p className="p-2.5 rounded-lg bg-[#FDF2F3] border border-[#EBC7CC] text-xs text-[#9E3D47]">
                    {profileErr}
                  </p>
                )}
                <div>
                  <label className="block text-xs font-medium text-[#5A514D] mb-1">
                    {tr('Full Name *', 'পুরো নাম *')}
                  </label>
                  <Input
                    required
                    value={profileDraft.name}
                    onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })}
                    className="py-2"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between gap-2 text-xs font-medium text-[#5A514D] mb-1">
                    <span>{tr('Email Address', 'ইমেইল ঠিকানা')}</span>
                    {emailLocked && (
                      <span className="inline-flex items-center gap-1 text-[0.6875rem] font-normal text-[#8A756E]">
                        <Lock className="w-3 h-3" />
                        <span>{tr('Cannot be changed', 'পরিবর্তন করা যাবে না')}</span>
                      </span>
                    )}
                  </label>
                  <Input
                    type="email"
                    disabled={emailLocked}
                    readOnly={emailLocked}
                    value={emailLocked ? displayEmail : profileDraft.email}
                    onChange={(e) => {
                      if (!emailLocked) {
                        setProfileDraft({ ...profileDraft, email: e.target.value });
                      }
                    }}
                    placeholder="you@gmail.com"
                    className={`py-2 ${emailLocked ? 'bg-[#F4EDE7] text-[#6F6561] cursor-not-allowed' : ''}`}
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between gap-2 text-xs font-medium text-[#5A514D] mb-1">
                    <span>{tr('Phone Number', 'ফোন নম্বর')}</span>
                    {phoneLocked && (
                      <span className="inline-flex items-center gap-1 text-[0.6875rem] font-normal text-[#8A756E]">
                        <Lock className="w-3 h-3" />
                        <span>{tr('Cannot be changed', 'পরিবর্তন করা যাবে না')}</span>
                      </span>
                    )}
                  </label>
                  <Input
                    type="tel"
                    inputMode="tel"
                    disabled={phoneLocked}
                    readOnly={phoneLocked}
                    value={phoneLocked ? user.phone : profileDraft.phone}
                    onChange={(e) => {
                      if (!phoneLocked) {
                        setProfileDraft({ ...profileDraft, phone: e.target.value });
                      }
                    }}
                    placeholder="01XXXXXXXXX"
                    className={`py-2 ${phoneLocked ? 'bg-[#F4EDE7] text-[#6F6561] cursor-not-allowed' : ''}`}
                  />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="submit"
                    variant="dark"
                    size="sm"
                    disabled={savingProfile}
                    leftIcon={<Check className="w-3.5 h-3.5" />}
                  >
                    {savingProfile ? tr('Saving…', 'সেভ হচ্ছে…') : tr('Save', 'সেভ')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingProfile(false);
                      setProfileErr(null);
                    }}
                  >
                    {tr('Cancel', 'বাতিল')}
                  </Button>
                </div>
              </form>
            ) : (
              <dl className="divide-y divide-[#F4EDE7] text-sm">
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-xs text-[#6F6561]">{tr('Name', 'নাম')}</dt>
                  <dd className="font-medium text-[#231F20] text-right truncate">{user.name}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-xs text-[#6F6561]">{tr('Email', 'ইমেইল')}</dt>
                  <dd className="font-medium text-[#231F20] text-right truncate">
                    {displayEmail || tr('Not added', 'যোগ করা হয়নি')}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-xs text-[#6F6561]">{tr('Phone', 'ফোন')}</dt>
                  <dd className="font-medium text-[#231F20] text-right tabular-nums">
                    {user.phone || tr('Not added', 'যোগ করা হয়নি')}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-xs text-[#6F6561]">{tr('Sign-in Method', 'সাইন ইনের পদ্ধতি')}</dt>
                  <dd className="font-medium text-[#231F20] text-right">{providerLabel}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-xs text-[#6F6561]">{tr('Member Since', 'সদস্য হয়েছেন')}</dt>
                  <dd className="text-xs text-[#5A514D] text-right tabular-nums">
                    {formatDate(user.createdAt)}
                  </dd>
                </div>
              </dl>
            )}
          </section>

          {/* Saved Delivery Location Card */}
          <section className="lg:col-span-7 bg-white border border-[#E7DDD5] rounded-2xl p-3.5 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F0E8E1]">
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#231F20] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#B86B77]" />
                <span>{tr('Saved Address', 'সেভ করা ঠিকানা')}</span>
              </h2>
              {!editingLocation && (
                <button
                  type="button"
                  onClick={startEditLocation}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B86B77] hover:text-[#231F20] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>
                    {user.defaultAddress
                      ? tr('Edit', 'এডিট')
                      : tr('Add Address', 'ঠিকানা যোগ করুন')}
                  </span>
                </button>
              )}
            </div>

            {editingLocation ? (
              <form onSubmit={handleSaveLocation} className="space-y-3">
                <LazyLocationSelector
                  delivery={locationDraft}
                  onChange={(patch) => setLocationDraft((prev) => ({ ...prev, ...patch }))}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <Button
                      type="submit"
                      variant="dark"
                      size="sm"
                      disabled={savingLocation}
                      leftIcon={<Check className="w-3.5 h-3.5" />}
                    >
                      {savingLocation ? tr('Saving…', 'সেভ হচ্ছে…') : tr('Save Address', 'ঠিকানা সেভ করুন')}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingLocation(false)}
                    >
                      {tr('Cancel', 'বাতিল')}
                    </Button>
                  </div>
                  {user.defaultAddress && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={savingLocation}
                      onClick={handleClearLocation}
                      leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                      className="text-[#9E3D47] border-[#EBC7CC] hover:bg-[#FDF2F3]"
                    >
                      {tr('Remove', 'মুছুন')}
                    </Button>
                  )}
                </div>
              </form>
            ) : user.defaultAddress && formattedSavedAddress ? (
              <div className="space-y-2.5 text-sm">
                <div className="p-3 rounded-xl bg-[#FAF6F2] border border-[#E7DDD5] space-y-1">
                  <p className="font-medium text-[#231F20] leading-relaxed break-words">
                    {formattedSavedAddress}
                  </p>
                  <p className="text-xs text-[#6F6561]">
                    {user.defaultAddress.zone === 'inside-dhaka'
                      ? tr('Inside Dhaka Delivery', 'ঢাকার ভেতরে ডেলিভারি')
                      : tr('Outside Dhaka Delivery', 'ঢাকার বাইরে ডেলিভারি')}
                    {user.defaultAddress.postalCode
                      ? ` · ${tr('Postal', 'পোস্ট কোড')}: ${user.defaultAddress.postalCode}`
                      : ''}
                  </p>
                </div>
                <p className="text-xs text-[#6F6561]">
                  {tr(
                    'This address is filled in for you at checkout. You can edit or remove it anytime.',
                    'চেকআউটের সময় এই ঠিকানা নিজে থেকেই বসে যাবে। যেকোনো সময় এটি বদলাতে বা মুছতে পারবেন।'
                  )}
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#FAF6F2] border border-dashed border-[#DFD3C8] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <p className="text-xs sm:text-sm text-[#6F6561]">
                  {tr(
                    'No address saved yet. Save one and it will be filled in for you at checkout.',
                    'এখনো কোনো ঠিকানা সেভ করা নেই। সেভ করে রাখলে চেকআউটে নিজে থেকেই বসে যাবে।'
                  )}
                </p>
                <Button
                  type="button"
                  variant="dark"
                  size="sm"
                  onClick={startEditLocation}
                  leftIcon={<MapPin className="w-3.5 h-3.5" />}
                  className="shrink-0"
                >
                  {tr('Add Address', 'ঠিকানা যোগ করুন')}
                </Button>
              </div>
            )}
          </section>

          {/* Support: opens the Contact page; replies arrive in the Messages tab */}
          <section className="lg:col-span-12 bg-white border border-[#E7DDD5] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4">
            <span className="w-11 h-11 rounded-xl bg-[#FBF4F5] border border-[#EBD3D7] text-[#B86B77] flex items-center justify-center shrink-0">
              <LifeBuoy className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-semibold text-[#231F20]">
                {tr('Need any support?', 'কোনো সাহায্য লাগবে?')}
              </h3>
              <p className="mt-0.5 text-xs sm:text-sm text-[#6F6561] leading-relaxed">
                {tr(
                  'A question or a problem with an order? Send us a message. Our reply will show in your Messages tab.',
                  'কোনো প্রশ্ন বা অর্ডার নিয়ে সমস্যা? আমাদের একটা মেসেজ পাঠান। উত্তর আপনার মেসেজ ট্যাবে দেখতে পাবেন।'
                )}
              </p>
            </div>
            <Button
              type="button"
              variant="dark"
              size="md"
              onClick={() => navigate('contact')}
              leftIcon={<MessageCircle className="w-4 h-4" />}
              className="shrink-0 w-full sm:w-auto"
            >
              {tr('Contact Support', 'সাপোর্টে যোগাযোগ করুন')}
            </Button>
          </section>
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <section className="space-y-2.5">
          <div className="flex items-start gap-1.5 px-1 text-[0.6875rem] sm:text-xs text-[#6F6561]">
            <ShieldAlert className="w-3.5 h-3.5 text-[#B86B77] shrink-0 mt-0.5" />
            <span>
              {tr(
                'You can cancel an order here while it is Pending. Once it is confirmed, it cannot be cancelled.',
                'অর্ডার “অপেক্ষায় আছে” অবস্থায় থাকা পর্যন্ত এখান থেকে বাতিল করতে পারবেন। নিশ্চিত হয়ে গেলে আর বাতিল করা যাবে না।'
              )}
            </span>
          </div>

          {ordersLoading ? (
            <PageLoader label={tr('Loading your orders…', 'আপনার অর্ডার লোড হচ্ছে…')} />
          ) : orders.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E7DDD5] p-6 text-sm text-[#6F6561]">
              {tr(
                "You haven't placed any orders yet.",
                'আপনি এখনো কোনো অর্ডার করেননি।'
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((ord) => {
                const isOpen = expandedOrderId === ord.id;
                const itemCount = ord.items.reduce((s, it) => s + it.quantity, 0);
                return (
                  <div
                    key={ord.id}
                    className="bg-white border border-[#E7DDD5] rounded-2xl overflow-hidden transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedOrderId(isOpen ? null : ord.id)}
                      aria-expanded={isOpen}
                      className="w-full p-3.5 sm:p-4 text-left hover:bg-[#FCF9F6] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[#FBF4F5] border border-[#EBC7CC]/70 flex items-center justify-center shrink-0 mt-0.5">
                          <Package className="w-4 h-4 text-[#B86B77]" />
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-mono text-xs sm:text-sm font-semibold text-[#231F20]">
                              {ord.orderNumber}
                            </p>
                            <span
                              className={`text-[0.6875rem] font-semibold px-2 py-0.5 rounded-md ${
                                ord.status === 'Pending'
                                  ? 'bg-[#FFF4E5] text-[#9A5B13]'
                                  : ord.status === 'Cancelled'
                                  ? 'bg-[#FDF2F3] text-[#9E3D47]'
                                  : ord.status === 'Delivered'
                                  ? 'bg-[#ECFDF5] text-[#065F46]'
                                  : 'bg-[#EEF5F0] text-[#2B5B3B]'
                              }`}
                            >
                              {statusLabel(ord.status)}
                            </span>
                          </div>
                          <p className="text-xs text-[#6F6561] truncate">
                            {formatDate(ord.createdAt)} ·{' '}
                            {tr(`${itemCount} ${itemCount === 1 ? 'item' : 'items'}`, `${num(itemCount)}টি আইটেম`)} ·{' '}
                            {tr('To:', 'প্রাপক:')} {ord.delivery.recipientName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <PriceText amount={ord.grandTotal} size="sm" />
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-[#6F6561]" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#6F6561]" />
                        )}
                      </div>
                    </button>

                    {isOpen && catalog && (
                      <div className="px-3.5 sm:px-5 pb-4 pt-3 border-t border-[#F0E8E1] bg-white">
                        <OrderDetailCard order={ord} catalog={catalog} variant="storefront" />
                        {ord.status === 'Pending' && (
                          <div className="mt-3 pt-3 border-t border-[#F0E8E1] flex justify-end">
                            <Button
                              variant="danger"
                              size="sm"
                              loading={cancellingOrderId === ord.id}
                              onClick={() => handleCancelOrder(ord)}
                            >
                              {tr('Cancel Order', 'অর্ডার বাতিল করুন')}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* WISHLIST TAB */}
      {activeTab === 'wishlist' && (
        <section>
          {wishlistProducts.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E7DDD5] p-6 text-sm text-[#6F6561]">
              {tr(
                'Your wishlist is empty. Tap the heart on any product to save it here.',
                'আপনার উইশলিস্ট খালি। যেকোনো পণ্যের হার্ট আইকনে চাপ দিলে সেটি এখানে জমা থাকবে।'
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {wishlistProducts.map((p) => {
                const variant = p.variants[0];
                const outOfStock = !p.isAvailable || !variant || variant.stock <= 0;
                return (
                  <div
                    key={p.id}
                    className="min-w-0 bg-white border border-[#E7DDD5] rounded-xl p-3.5 sm:p-4 flex flex-col justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => navigate('product', { productSlug: p.slug })}
                      className="text-left cursor-pointer"
                    >
                      <p className="text-xs text-[#6F6561]">{p.subcategory || p.brand || p.category}</p>
                      <h3 className="font-display text-base font-semibold text-[#231F20] mt-0.5 break-words hover:text-[#B86B77]">
                        {p.name}
                      </h3>
                      <div className="mt-1.5">
                        <PriceText amount={variant?.price ?? p.basePrice} size="md" />
                      </div>
                      {outOfStock && (
                        <p className="text-xs font-medium text-[#9E3D47] mt-1">{tr('Out of stock', 'স্টক শেষ')}</p>
                      )}
                    </button>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="dark"
                        size="sm"
                        fullWidth
                        disabled={outOfStock}
                        onClick={() => variant && addProductToCart(p, variant.id, 1)}
                      >
                        {tr('Add to Bag', 'ব্যাগে যোগ করুন')}
                      </Button>
                      <IconButton
                        label={tr('Remove from wishlist', 'উইশলিস্ট থেকে সরান')}
                        tone="outline"
                        size="sm"
                        onClick={() => toggleWishlist(p.id)}
                        className="text-[#9E3D47]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SAVED BOXES TAB */}
      {activeTab === 'messages' && <MyMessages />}

      {activeTab === 'saved' && (
        <section>
          {savedBoxes.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E7DDD5] p-6 text-sm text-[#6F6561]">
              {tr(
                "You haven't saved any gift boxes yet. Build a box and save it, and you will find it here.",
                'আপনি এখনো কোনো গিফট বক্স সেভ করেননি। বক্স বানিয়ে সেভ করলে এখানে পাবেন।'
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {savedBoxes.map((cfg) => {
                const box = catalog?.boxes.find((b) => b.id === cfg.boxId);
                const total = catalog ? calculateGiftBoxPrice(cfg, catalog).subtotal : 0;
                return (
                  <div
                    key={cfg.id}
                    className="min-w-0 bg-white border border-[#E7DDD5] rounded-xl p-3.5 sm:p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs text-[#6F6561]">
                        {box?.dimensions || tr('Custom Box', 'কাস্টম বক্স')}
                      </p>
                      <h3 className="font-display text-base font-semibold text-[#231F20] mt-0.5 break-words">
                        {box?.colorName || tr('Saved Gift Box', 'সেভ করা গিফট বক্স')}
                      </h3>
                      <p className="text-xs text-[#6F6561] mt-0.5">
                        {tr(
                          `${cfg.selectedProducts.length} gifts inside`,
                          `ভেতরে ${num(cfg.selectedProducts.length)}টি উপহার`
                        )}
                      </p>
                      <div className="mt-1.5">
                        <PriceText amount={total} size="md" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="dark"
                        size="sm"
                        fullWidth
                        onClick={() => loadConfigIntoBuilder(cfg, 1)}
                      >
                        {tr('Open in Builder', 'বিল্ডারে খুলুন')}
                      </Button>
                      <IconButton
                        label={tr('Delete saved box', 'সেভ করা বক্স মুছুন')}
                        tone="outline"
                        size="sm"
                        onClick={() => handleDeleteSaved(cfg.id)}
                        className="text-[#9E3D47]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
