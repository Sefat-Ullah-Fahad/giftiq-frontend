'use client';

import React, { useEffect, useState } from 'react';
import { Mail, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { isRemoteApiConfigured } from '@/lib/backendConfig';
import { isFirebaseConfigured } from '@/lib/firebaseClient';
import type { UserProfile } from '@/types';
import { UserAvatar } from '@/components/UserAvatar';
import { Button, Input } from '@/components/ui';

interface AuthPanelProps {
  title?: string;
  subtitle?: string;
  notice?: string;
  initialMode?: 'login' | 'register';
  onSuccess?: (user: UserProfile) => void;
  className?: string;
}

const DEMO_GOOGLE_ACCOUNTS = [
  { name: 'Fahad (Admin)', email: 'fahad.exprovia@gmail.com' },
  { name: 'Nusrat Jahan', email: 'nusrat@example.com' },
];

export function AuthPanel({
  title,
  subtitle,
  notice,
  initialMode = 'login',
  onSuccess,
  className = '',
}: AuthPanelProps) {
  const { login, loginWithPhone, registerWithPhone, loginWithGoogle, register, notify } =
    useStore();
  const { tr } = useLanguage();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [method, setMethod] = useState<'email' | 'phone'>('email');
  const [showGooglePicker, setShowGooglePicker] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googlePhoto, setGooglePhoto] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const [emailForm, setEmailForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [phoneForm, setPhoneForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
  });

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const finishAuth = (loggedUser: UserProfile, isNew: boolean) => {
    notify(
      isNew
        ? tr(
            `Account created for ${loggedUser.name}.`,
            `${loggedUser.name}-এর অ্যাকাউন্ট তৈরি হয়েছে।`
          )
        : tr(`Welcome back, ${loggedUser.name}.`, `স্বাগতম, ${loggedUser.name}।`),
      'success'
    );
    if (onSuccess) onSuccess(loggedUser);
  };

  const handleGoogleSignIn = async (name: string, email: string, avatarUrl?: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const logged = await loginWithGoogle({ name, email, avatarUrl });
      setShowGooglePicker(false);
      finishAuth(logged, false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr('Google sign-in failed.', 'গুগল সাইন ইন সম্পন্ন করা যায়নি।')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (method === 'email') {
        if (mode === 'login') {
          const logged = await login(emailForm.email, emailForm.password);
          finishAuth(logged, false);
        } else {
          const created = await register(emailForm);
          finishAuth(created, true);
        }
      } else {
        if (mode === 'login') {
          const logged = await loginWithPhone(phoneForm.phone, phoneForm.password);
          finishAuth(logged, false);
        } else {
          const created = await registerWithPhone({
            name: phoneForm.name,
            phone: phoneForm.phone,
            password: phoneForm.password,
            email: phoneForm.email || undefined,
          });
          finishAuth(created, true);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr('Authentication failed.', 'লগইন সম্পন্ন করা যায়নি।')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`bg-white border border-[#E7DDD5] rounded-2xl p-4 sm:p-6 space-y-4 ${className}`}
    >
      <div className="text-center">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#231F20]">
          {title ||
            (mode === 'login'
              ? tr('Sign In', 'সাইন ইন')
              : tr('Create Account', 'অ্যাকাউন্ট তৈরি করুন'))}
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-[#6F6561]">
          {subtitle ||
            tr(
              'Sign in with Google, mobile number, or Gmail to place orders and view order status.',
              'অর্ডার করতে ও অর্ডারের অবস্থা দেখতে গুগল, মোবাইল নম্বর অথবা জিমেইল দিয়ে সাইন ইন করুন।'
            )}
        </p>
      </div>

      {notice && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FBF4F5] border border-[#EBC7CC] text-xs text-[#6E3B43] leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-[#B86B77] shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {/* Continue with Google */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => {
            if (isFirebaseConfigured && isRemoteApiConfigured) {
              void handleGoogleSignIn('', '');
              return;
            }
            setShowGooglePicker((prev) => !prev);
            setError(null);
          }}
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-[#D9CCC1] bg-white hover:bg-[#FAF6F2] text-sm font-medium text-[#231F20] transition-colors cursor-pointer disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>{tr('Continue with Google', 'গুগল দিয়ে চালিয়ে যান')}</span>
        </button>

        {showGooglePicker && !(isFirebaseConfigured && isRemoteApiConfigured) && (
          <div className="p-3.5 rounded-xl bg-[#FAF6F2] border border-[#E7DDD5] space-y-3">
            <p className="text-[11px] font-medium text-[#6F6561]">
              {tr(
                'Demo Google Login — pick an account or enter any Gmail:',
                'ডেমো গুগল লগইন — একটি অ্যাকাউন্ট বাছুন অথবা যেকোনো জিমেইল লিখুন:'
              )}
            </p>
            <div className="space-y-1.5">
              {DEMO_GOOGLE_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleGoogleSignIn(acct.name, acct.email)}
                  className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg bg-white border border-[#E7DDD5] hover:border-[#B86B77] text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UserAvatar name={acct.name} size="xs" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#231F20] truncate">{acct.name}</p>
                      <p className="text-[11px] text-[#6F6561] truncate">{acct.email}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-[#B86B77] shrink-0">
                    {tr('Use', 'বাছুন')}
                  </span>
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-[#E7DDD5] space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  type="text"
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder={tr('Your name (optional)', 'আপনার নাম (ঐচ্ছিক)')}
                  className="py-2 text-xs bg-white"
                />
                <Input
                  type="url"
                  value={googlePhoto}
                  onChange={(e) => setGooglePhoto(e.target.value)}
                  placeholder={tr('Profile photo URL (optional)', 'ছবির লিংক (ঐচ্ছিক)')}
                  className="py-2 text-xs bg-white"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  type="email"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="py-2 text-xs bg-white flex-1"
                />
                <Button
                  type="button"
                  variant="dark"
                  size="sm"
                  disabled={submitting || !googleEmail.trim()}
                  onClick={() => handleGoogleSignIn(googleName, googleEmail, googlePhoto.trim() || undefined)}
                >
                  {tr('Continue', 'এগিয়ে যান')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E7DDD5]" />
        <span className="text-[11px] uppercase tracking-wider text-[#8A7E79]">
          {tr('or', 'অথবা')}
        </span>
        <div className="h-px flex-1 bg-[#E7DDD5]" />
      </div>

      {/* Sign In / Register Mode Switch */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F4EDE7]">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError(null);
          }}
          className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            mode === 'login' ? 'bg-white text-[#231F20] shadow-xs' : 'text-[#6F6561]'
          }`}
        >
          {tr('Sign In', 'সাইন ইন')}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError(null);
          }}
          className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            mode === 'register' ? 'bg-white text-[#231F20] shadow-xs' : 'text-[#6F6561]'
          }`}
        >
          {tr('Create Account', 'অ্যাকাউন্ট তৈরি')}
        </button>
      </div>

      {/* Gmail / Phone Method Tabs */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setMethod('email');
            setError(null);
          }}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            method === 'email'
              ? 'bg-[#FBF4F5] border-[#B86B77] text-[#231F20]'
              : 'bg-white border-[#E7DDD5] text-[#6F6561] hover:border-[#C9AEB2]'
          }`}
        >
          <Mail className="w-3.5 h-3.5 shrink-0" />
          <span>{tr('Gmail / Email', 'জিমেইল / ইমেইল')}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMethod('phone');
            setError(null);
          }}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            method === 'phone'
              ? 'bg-[#FBF4F5] border-[#B86B77] text-[#231F20]'
              : 'bg-white border-[#E7DDD5] text-[#6F6561] hover:border-[#C9AEB2]'
          }`}
        >
          <Phone className="w-3.5 h-3.5 shrink-0" />
          <span>{tr('Phone Number', 'ফোন নম্বর')}</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-[#FDF2F3] border border-[#EBC7CC] text-xs text-[#9E3D47]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {method === 'email' ? (
          <>
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#5A514D] mb-1">
                    {tr('Full Name *', 'পুরো নাম *')}
                  </label>
                  <Input
                    required
                    type="text"
                    value={emailForm.name}
                    onChange={(e) => setEmailForm({ ...emailForm, name: e.target.value })}
                    placeholder={tr('Your full name', 'আপনার পুরো নাম')}
                    className="py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A514D] mb-1">
                    {tr('Phone Number (optional)', 'ফোন নম্বর (ঐচ্ছিক)')}
                  </label>
                  <Input
                    type="tel"
                    inputMode="tel"
                    value={emailForm.phone}
                    onChange={(e) => setEmailForm({ ...emailForm, phone: e.target.value })}
                    placeholder="01XXXXXXXXX"
                    className="py-2.5"
                  />
                </div>
              </>
            )}
            <div>
              <label className="block text-xs font-medium text-[#5A514D] mb-1">
                {mode === 'login'
                  ? tr('Gmail / Email (or Phone)', 'জিমেইল / ইমেইল (অথবা ফোন)')
                  : tr('Gmail / Email Address *', 'জিমেইল / ইমেইল ঠিকানা *')}
              </label>
              <Input
                required
                type={mode === 'login' ? 'text' : 'email'}
                value={emailForm.email}
                onChange={(e) => setEmailForm({ ...emailForm, email: e.target.value })}
                placeholder={mode === 'login' ? 'you@gmail.com / 017XXXXXXXX' : 'you@gmail.com'}
                className="py-2.5"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A514D] mb-1">
                {tr('Password *', 'পাসওয়ার্ড *')}
              </label>
              <Input
                required
                type="password"
                value={emailForm.password}
                onChange={(e) => setEmailForm({ ...emailForm, password: e.target.value })}
                placeholder={
                  mode === 'register'
                    ? tr('Minimum 6 characters', 'কমপক্ষে ৬ অক্ষর')
                    : tr('Enter password', 'পাসওয়ার্ড লিখুন')
                }
                className="py-2.5"
              />
            </div>
          </>
        ) : (
          <>
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#5A514D] mb-1">
                  {tr('Full Name *', 'পুরো নাম *')}
                </label>
                <Input
                  required
                  type="text"
                  value={phoneForm.name}
                  onChange={(e) => setPhoneForm({ ...phoneForm, name: e.target.value })}
                  placeholder={tr('Your full name', 'আপনার পুরো নাম')}
                  className="py-2.5"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#5A514D] mb-1">
                {tr('Mobile Number *', 'মোবাইল নম্বর *')}
              </label>
              <Input
                required
                type="tel"
                inputMode="tel"
                value={phoneForm.phone}
                onChange={(e) => setPhoneForm({ ...phoneForm, phone: e.target.value })}
                placeholder="01XXXXXXXXX"
                className="py-2.5"
              />
            </div>
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#5A514D] mb-1">
                  {tr('Gmail (optional)', 'জিমেইল (ঐচ্ছিক)')}
                </label>
                <Input
                  type="email"
                  value={phoneForm.email}
                  onChange={(e) => setPhoneForm({ ...phoneForm, email: e.target.value })}
                  placeholder="you@gmail.com"
                  className="py-2.5"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#5A514D] mb-1">
                {tr('Password *', 'পাসওয়ার্ড *')}
              </label>
              <Input
                required
                type="password"
                value={phoneForm.password}
                onChange={(e) => setPhoneForm({ ...phoneForm, password: e.target.value })}
                placeholder={tr('Enter password', 'পাসওয়ার্ড লিখুন')}
                className="py-2.5"
              />
            </div>
          </>
        )}

        <Button type="submit" variant="dark" size="lg" fullWidth disabled={submitting}>
          {submitting
            ? tr('Please wait…', 'অপেক্ষা করুন…')
            : mode === 'login'
            ? tr('Sign In', 'সাইন ইন')
            : tr('Create Account', 'অ্যাকাউন্ট তৈরি করুন')}
        </Button>
      </form>

      {!(isFirebaseConfigured && isRemoteApiConfigured) && (
        <div className="pt-4 border-t border-[#F0E8E1] text-[11px] text-[#6F6561] space-y-1">
          <p className="font-medium text-[#5A514D]">
            {tr('Preview Mode (add .env to go live):', 'প্রিভিউ মোড (লাইভ করতে .env বসান):')}
          </p>
          <p>
            {tr(
              'Enter any email or phone with any password to sign in.',
              'যেকোনো ইমেইল বা ফোন নম্বর ও পাসওয়ার্ড দিয়ে লগইন করতে পারবেন।'
            )}
          </p>
          <p>
            {tr('Initial Admin:', 'প্রাথমিক অ্যাডমিন:')}{' '}
            <span className="font-mono">fahad.exprovia@gmail.com</span>
          </p>
        </div>
      )}
    </div>
  );
}
