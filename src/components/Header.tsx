'use client';

import React, { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, LogOut, Menu, ShoppingBag, User, X } from 'lucide-react';
import { useStore, routeToHref } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import type { PageRoute } from '@/types';
import { AnnouncementBar } from '@/components/AnnouncementBar';
import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
import { UserAvatar } from '@/components/UserAvatar';
import { NotificationBell } from '@/components/NotificationBell';
import { getDisplayEmail } from '@/lib/avatar';
import { Button, IconButton } from '@/components/ui';

export const Header = memo(function Header() {
  const { catalog, route, cartCount, user, logout, navigate } = useStore();
  const { tr, num } = useLanguage();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [portalMounted, setPortalMounted] = useState(false);

  useEffect(() => {
    setPortalMounted(true);
  }, []);

  const settings = catalog?.settings;
  const navLinks: Array<{ label: string; route: PageRoute }> = [
    { label: tr('Build a Box', 'বক্স সাজান'), route: 'builder' },
    { label: tr('Products', 'প্রোডাক্ট'), route: 'shop' },
    { label: tr('Ready-Made', 'রেডি-মেড'), route: 'ready-made' },
    { label: tr('About Us', 'আমাদের সম্পর্কে'), route: 'about' },
  ];

  const headerWrapRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = headerWrapRef.current;
    if (!el) return;

    const updateHeight = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--site-header-height', `${h}px`);
      }
    };

    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [profileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleEscape);
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <div ref={headerWrapRef} className="sticky top-0 z-40">
      <AnnouncementBar text={settings?.announcementBar} show={settings?.showAnnouncement} />

      <header className="relative bg-[#FCF9F6]/95 backdrop-blur-md border-b border-[#E7DDD5]">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 xl:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3 lg:gap-4 xl:gap-6 min-w-0">
          <Link
            href="/"
            onClick={closeMobile}
            aria-label={tr('Giftiq home', 'Giftiq হোম')}
            className="inline-flex items-center shrink-0 min-w-0"
          >
            <BrandMark size="md" hideWordmarkOnMobile />
          </Link>

          <nav
            aria-label={tr('Primary navigation', 'প্রধান মেনু')}
            className="hidden lg:flex items-center lg:gap-5 xl:gap-7 text-sm xl:text-[0.9375rem] font-medium text-[#5A514D] min-w-0"
          >
            {navLinks.map((item) => {
              const active =
                route === item.route;
              return (
                <Link
                  key={item.route}
                  href={routeToHref(item.route)}
                  aria-current={active ? 'page' : undefined}
                  className={`nav-link group relative py-1 whitespace-nowrap shrink-0 transition-colors duration-300 ease-out ${
                    active ? 'text-[#231F20]' : 'hover:text-[#231F20]'
                  }`}
                >
                  <span className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-px">
                    {item.label}
                  </span>
                  {/* Underline grows from the centre on hover; stays full under the current page. */}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#B86B77] origin-center transition-transform duration-300 ease-out ${
                      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 shrink-0">
            <LanguageToggle compact />

            <Link
              href="/cart"
              onClick={closeMobile}
              aria-label={tr(
                `Shopping bag, ${cartCount} item${cartCount === 1 ? '' : 's'}`,
                `শপিং ব্যাগ, ${num(cartCount)}টি আইটেম`
              )}
              className="relative inline-flex items-center gap-1 px-1.5 sm:px-2 py-2 text-sm font-medium text-[#231F20] hover:text-[#B86B77] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-5 h-5" strokeWidth={1.7} />
              <span className="tabular-nums text-xs font-semibold">{num(cartCount)}</span>
            </Link>

            {user && (
              <NotificationBell
                variant="store"
                onOpen={(n) => {
                  closeMobile();
                  if (n.type === 'order_status') router.push('/account?tab=orders');
                  else if (n.type === 'message_reply') router.push('/account?tab=messages');
                  else if (user.role === 'admin') router.push('/admin');
                }}
              />
            )}

            {user ? (
              <div ref={profileRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-label={tr('Open profile menu', 'প্রোফাইল মেনু খুলুন')}
                  aria-expanded={profileOpen}
                  className="rounded-full ring-1 ring-[#E7DDD5] hover:ring-[#B86B77] transition-all cursor-pointer shrink-0 inline-flex items-center justify-center"
                >
                  <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-[#E7DDD5] shadow-xl py-2 z-50">
                    <div className="px-3.5 py-2.5 border-b border-[#F0E8E1] flex items-center gap-2.5">
                      <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#231F20] truncate">
                          {user.name}
                        </p>
                        <p className="text-xs text-[#6F6561] truncate">
                          {getDisplayEmail(user.email) || user.phone}
                        </p>
                      </div>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/account"
                        onClick={() => {
                          setProfileOpen(false);
                          closeMobile();
                        }}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#231F20] hover:bg-[#FAF6F2] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6F6561]" />
                        <span>{tr('My Account & Orders', 'মাই অ্যাকাউন্ট ও অর্ডার')}</span>
                      </Link>

                      {user.role === 'admin' && (
                        <Link
                          href="/admin"
                          onClick={() => {
                            setProfileOpen(false);
                            closeMobile();
                          }}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#231F20] hover:bg-[#FAF6F2] transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4 text-[#6F6561]" />
                          <span>{tr('Dashboard', 'ড্যাশবোর্ড')}</span>
                        </Link>
                      )}
                    </div>

                    <div className="pt-1 border-t border-[#F0E8E1]">
                      <button
                        type="button"
                        onClick={async () => {
                          setProfileOpen(false);
                          closeMobile();
                          if (await logout()) navigate('home');
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#9E3D47] hover:bg-[#FDF2F3] transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{tr('Sign Out', 'সাইন আউট')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  href="/account?mode=login"
                  onClick={closeMobile}
                  className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-sm font-medium leading-[1.4] text-[#231F20] border border-[#DFD3C8] hover:border-[#B86B77] hover:bg-white transition-colors whitespace-nowrap shrink-0"
                >
                  {tr('Sign In', 'সাইন ইন')}
                </Link>
                <Link
                  href="/account?mode=register"
                  onClick={closeMobile}
                  className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-lg text-sm font-semibold leading-[1.4] text-white bg-[#231F20] hover:bg-[#B86B77] transition-colors whitespace-nowrap shrink-0"
                >
                  {tr('Create Account', 'অ্যাকাউন্ট খুলুন')}
                </Link>
              </div>
            )}

            <div className="flex lg:hidden shrink-0">
              <IconButton
                label={tr('Open or close menu', 'মেনু খুলুন বা বন্ধ করুন')}
                size="md"
                aria-expanded={mobileOpen}
                aria-controls="mobile-side-drawer"
                onClick={() => setMobileOpen((v) => !v)}
                className="text-[#231F20]"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </IconButton>
            </div>
          </div>
        </div>
      </header>

      {portalMounted &&
        createPortal(
          <div
            aria-hidden={!mobileOpen}
            className={`lg:hidden fixed inset-0 z-50 transition-[opacity,visibility] duration-300 ease-out ${
              mobileOpen
                ? 'opacity-100 visible pointer-events-auto'
                : 'opacity-0 invisible pointer-events-none'
            }`}
          >
            {/* Backdrop */}
            <div
              onClick={closeMobile}
              className="absolute inset-0 bg-[#161112]/45 backdrop-blur-[2px]"
            />

            {/* Side Drawer Panel */}
            <aside
              id="mobile-side-drawer"
              role="dialog"
              aria-modal="true"
              aria-label={tr('Menu', 'মেনু')}
              className={`absolute top-0 right-0 h-dvh w-[84vw] max-w-[340px] bg-[#FCF9F6] border-l border-[#E7DDD5] shadow-2xl flex flex-col transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                mobileOpen ? 'translate-x-0' : 'translate-x-full'
              }`}
            >
              {/* Drawer Header */}
              <div className="h-14 sm:h-16 px-4 flex items-center justify-between border-b border-[#E7DDD5] bg-white shrink-0">
                <Link href="/" onClick={closeMobile} aria-label={tr('Giftiq home', 'Giftiq হোম')}>
                  <BrandMark size="sm" />
                </Link>
                <IconButton
                  label={tr('Close menu', 'মেনু বন্ধ করুন')}
                  size="md"
                  onClick={closeMobile}
                  className="text-[#231F20]"
                >
                  <X className="w-5 h-5" />
                </IconButton>
              </div>

              {/* Drawer Scroll Content */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
                {user ? (
                  <Link
                    href="/account"
                    onClick={closeMobile}
                    className="flex items-center gap-3 p-2.5 mb-2 rounded-xl bg-white border border-[#E7DDD5] hover:border-[#B86B77] transition-colors"
                  >
                    <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#231F20] truncate">{user.name}</p>
                      <p className="text-xs text-[#6F6561] truncate">
                        {getDisplayEmail(user.email) || user.phone}
                      </p>
                    </div>
                  </Link>
                ) : (
                  <div className="grid grid-cols-2 gap-2 pb-3 mb-2 border-b border-[#E7DDD5]">
                    <Link
                      href="/account?mode=login"
                      onClick={closeMobile}
                      className="py-2.5 text-center rounded-xl text-sm font-medium leading-[1.4] text-[#231F20] bg-white border border-[#DFD3C8] hover:border-[#B86B77] transition-colors"
                    >
                      {tr('Sign In', 'সাইন ইন')}
                    </Link>
                    <Link
                      href="/account?mode=register"
                      onClick={closeMobile}
                      className="py-2.5 text-center rounded-xl text-sm font-semibold leading-[1.4] text-white bg-[#231F20] hover:bg-[#B86B77] transition-colors"
                    >
                      {tr('Create Account', 'অ্যাকাউন্ট খুলুন')}
                    </Link>
                  </div>
                )}

                <div className="space-y-1">
                  {[
                    ...navLinks,
                    {
                      label: tr('Contact Us', 'যোগাযোগ করুন'),
                      route: 'contact' as PageRoute,
                    },
                  ].map((item) => (
                    <Link
                      key={item.route}
                      href={routeToHref(item.route)}
                      onClick={closeMobile}
                      className={`block w-full text-left px-3.5 py-3 rounded-xl text-[0.9375rem] font-medium transition-[background-color,color,padding] duration-300 ease-out ${
                        route === item.route
                          ? 'bg-[#F7ECEE] text-[#231F20]'
                          : 'text-[#5A514D] hover:bg-[#F4EDE7] hover:text-[#231F20] hover:pl-4'
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>

                {user && (
                  <div className="pt-3 mt-2 border-t border-[#E7DDD5] space-y-1">
                    <Link
                      href="/account"
                      onClick={closeMobile}
                      className="flex items-center gap-2.5 w-full px-3.5 py-3 rounded-xl text-[0.9375rem] font-medium text-[#231F20] hover:bg-[#F4EDE7] transition-colors"
                    >
                      <User className="w-4 h-4 text-[#6F6561]" />
                      <span>{tr('My Account & Orders', 'মাই অ্যাকাউন্ট ও অর্ডার')}</span>
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        href="/admin"
                        onClick={closeMobile}
                        className="flex items-center gap-2.5 w-full px-3.5 py-3 rounded-xl text-[0.9375rem] font-medium text-[#231F20] hover:bg-[#F4EDE7] transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#6F6561]" />
                        <span>{tr('Dashboard', 'ড্যাশবোর্ড')}</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        closeMobile();
                        if (await logout()) navigate('home');
                      }}
                      className="flex items-center gap-2.5 w-full px-3.5 py-3 rounded-xl text-[0.9375rem] font-medium text-[#9E3D47] hover:bg-[#FDF2F3] transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{tr('Sign Out', 'সাইন আউট')}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Drawer Footer CTA */}
              <div className="p-4 border-t border-[#E7DDD5] bg-white pb-safe shrink-0">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => {
                    closeMobile();
                    navigate('builder', { step: 1 });
                  }}
                >
                  {tr('Build Your Gift Box', 'নিজের মতো গিফট বক্স সাজান')}
                </Button>
              </div>
            </aside>
          </div>,
          document.body
        )}
    </div>
  );
});
