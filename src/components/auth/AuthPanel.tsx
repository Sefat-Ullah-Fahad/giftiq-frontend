'use client';

import React, { useEffect, useId, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Eye, EyeOff, Gift, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import type { UserProfile } from '@/types';
import { Button } from '@/components/ui';
import { friendlyAuthError, validateAuthForm, type FriendlyAuthError } from '@/lib/authErrors';

interface AuthPanelProps {
  title?: string;
  subtitle?: string;
  notice?: string;
  initialMode?: 'login' | 'register';
  onSuccess?: (user: UserProfile) => void;
  className?: string;
}

/** A labelled input with a leading icon and an optional trailing control. */
function AuthField({
  label,
  icon: Icon,
  hint,
  trailing,
  invalid,
  ...inputProps
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
  trailing?: React.ReactNode;
  invalid?: boolean;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[0.8125rem] font-medium text-[#4A423F] mb-1.5">
        {label}
      </label>
      <div className="relative">
        <Icon className="w-[18px] h-[18px] text-[#A0938D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id={id}
          {...inputProps}
          aria-invalid={invalid || undefined}
          className={`w-full min-w-0 h-12 pl-11 ${trailing ? 'pr-12' : 'pr-4'} text-[0.9375rem] bg-[#FDFBF9] border ${invalid ? 'border-[#D9707F] ring-4 ring-[#D9707F]/10' : 'border-[#E2D7CE]'} rounded-xl text-[#231F20] placeholder:text-[#B3A8A2] transition-colors hover:border-[#D2C3B8] focus:bg-white focus:border-[#B86B77] focus:outline-none focus:ring-4 focus:ring-[#B86B77]/10`}
        />
        {trailing && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{trailing}</div>}
      </div>
      {hint && <p className="mt-1 text-[0.71875rem] text-[#8A7E79]">{hint}</p>}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
  );
}

export function AuthPanel({
  title,
  subtitle,
  notice,
  initialMode = 'login',
  onSuccess,
  className = '',
}: AuthPanelProps) {
  const { login, loginWithPhone, registerWithPhone, loginWithGoogle, register, notify } = useStore();
  const { tr } = useLanguage();
  const switchId = useId();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [method, setMethod] = useState<'email' | 'phone'>('email');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const [emailForm, setEmailForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [phoneForm, setPhoneForm] = useState({ name: '', phone: '', email: '', password: '' });

  const [error, setError] = useState<FriendlyAuthError | null>(null);
  const [submitting, setSubmitting] = useState<'form' | 'google' | null>(null);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
  };

  const finishAuth = (loggedUser: UserProfile, isNew: boolean) => {
    const name = loggedUser.name?.trim();
    if (isNew) {
      notify(
        tr(
          'Your account is ready. Your bag and saved boxes now stay with you.',
          'আপনার অ্যাকাউন্ট তৈরি হয়ে গেছে। ব্যাগ ও সেভ করা বক্স এখন আপনার অ্যাকাউন্টেই থাকবে।'
        ),
        'success',
        { title: name ? tr(`Welcome, ${name}!`, `স্বাগতম, ${name}!`) : tr('Account created', 'অ্যাকাউন্ট তৈরি হয়েছে') }
      );
    } else {
      notify(tr('You are signed in.', 'আপনি সাইন ইন করেছেন।'), 'success', {
        title: name ? tr(`Welcome back, ${name}!`, `আবার স্বাগতম, ${name}!`) : tr('Signed in', 'সাইন ইন হয়েছে'),
      });
    }
    if (onSuccess) onSuccess(loggedUser);
  };

  const showError = (err: FriendlyAuthError) => {
    setError(err);
    notify(err.message, 'error', { title: err.title });
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting('google');
    try {
      const logged = await loginWithGoogle();
      finishAuth(logged, false);
    } catch (err) {
      const friendly = friendlyAuthError(err, { mode, method: 'google' }, tr);
      // Closing the Google window yourself is not an error worth a red alert
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        notify(friendly.message, 'default', { title: friendly.title });
      } else {
        showError(friendly);
      }
    } finally {
      setSubmitting(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const ctx = { mode, method } as const;
    const values = method === 'email' ? emailForm : phoneForm;
    const invalid = validateAuthForm(values, ctx, tr);
    if (invalid) {
      setError(invalid);
      return;
    }
    setSubmitting('form');
    try {
      if (method === 'email') {
        if (mode === 'login') {
          finishAuth(await login(emailForm.email, emailForm.password), false);
        } else {
          finishAuth(await register(emailForm), true);
        }
      } else if (mode === 'login') {
        finishAuth(await loginWithPhone(phoneForm.phone, phoneForm.password), false);
      } else {
        const created = await registerWithPhone({
          name: phoneForm.name,
          phone: phoneForm.phone,
          password: phoneForm.password,
          email: phoneForm.email || undefined,
        });
        finishAuth(created, true);
      }
    } catch (err) {
      showError(friendlyAuthError(err, { mode, method }, tr));
    } finally {
      setSubmitting(null);
    }
  };

  const isLogin = mode === 'login';
  const busy = submitting !== null;
  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword((v) => !v)}
      aria-label={showPassword ? tr('Hide password', 'পাসওয়ার্ড লুকান') : tr('Show password', 'পাসওয়ার্ড দেখান')}
      aria-pressed={showPassword}
      className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#8A7E79] hover:text-[#231F20] hover:bg-[#F4EDE7] transition-colors cursor-pointer"
    >
      {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
    </button>
  );

  const segmentClass = (active: boolean) =>
    `relative z-10 flex items-center justify-center gap-1.5 h-10 rounded-[10px] text-[0.8125rem] font-semibold transition-colors cursor-pointer ${
      active ? 'text-[#231F20]' : 'text-[#7D726E] hover:text-[#231F20]'
    }`;

  return (
    <div
      className={`bg-white border border-[#E7DDD5] rounded-3xl p-5 sm:p-8 shadow-[0_24px_60px_-36px_rgba(35,31,32,0.35)] ${className}`}
    >
      {/* Heading */}
      <div className="text-center">
        <span className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-[#F7ECEE] text-[#B86B77] flex items-center justify-center">
          <Gift className="w-6 h-6" />
        </span>
        <h2 className="font-display text-[1.625rem] sm:text-[1.875rem] font-semibold text-[#231F20] text-balance">
          {title || (isLogin ? tr('Welcome back', 'আবার স্বাগতম') : tr('Create your account', 'আপনার অ্যাকাউন্ট তৈরি করুন'))}
        </h2>
        <p className="mt-2 text-sm text-[#6F6561] leading-relaxed text-balance">
          {subtitle ||
            (isLogin
              ? tr(
                  'Sign in to place orders, follow your orders and keep your saved boxes.',
                  'অর্ডার করতে, অর্ডারের খবর দেখতে আর সেভ করা বক্স পেতে সাইন ইন করুন।'
                )
              : tr(
                  'It takes less than a minute. Your bag and saved boxes stay with your account.',
                  'এক মিনিটও লাগবে না। আপনার ব্যাগ ও সেভ করা বক্স অ্যাকাউন্টে থেকে যাবে।'
                ))}
        </p>
      </div>

      {notice && (
        <div className="mt-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FBF4F5] border border-[#EBC7CC] text-[0.8125rem] text-[#6E3B43] leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-[#B86B77] shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {/* Sign in / Create account */}
      <div role="tablist" aria-label={tr('Sign in or create account', 'সাইন ইন বা নতুন অ্যাকাউন্ট')} className="mt-6 grid grid-cols-2 p-1 rounded-xl bg-[#F4EDE7]">
        {(['login', 'register'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => switchMode(m)}
            className={segmentClass(mode === m)}
          >
            {mode === m && (
              <motion.span
                layoutId={`${switchId}-mode`}
                className="absolute inset-0 -z-10 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(35,31,32,0.12)]"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            {m === 'login' ? tr('Sign In', 'সাইন ইন') : tr('Create Account', 'নতুন অ্যাকাউন্ট')}
          </button>
        ))}
      </div>

      {/* Google */}
      <button
        type="button"
        onClick={() => void handleGoogleSignIn()}
        disabled={busy}
        className="mt-5 w-full h-12 flex items-center justify-center gap-3 px-4 rounded-xl border border-[#DCCFC5] bg-white hover:bg-[#FAF6F2] hover:border-[#CDBDB1] text-[0.9375rem] font-medium text-[#231F20] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {submitting === 'google' ? (
          <span className="w-[18px] h-[18px] rounded-full border-2 border-[#E7DDD5] border-t-[#B86B77] animate-spin" />
        ) : (
          <GoogleIcon />
        )}
        <span>{tr('Continue with Google', 'গুগল দিয়ে চালিয়ে যান')}</span>
      </button>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#EAE0D6]" />
        <span className="text-xs text-[#8A7E79]">
          {isLogin ? tr('or sign in with', 'অথবা ইমেইল বা মোবাইল নম্বর দিয়ে') : tr('or sign up with', 'অথবা ইমেইল বা মোবাইল নম্বর দিয়ে')}
        </span>
        <div className="h-px flex-1 bg-[#EAE0D6]" />
      </div>

      {/* Email / Phone */}
      <div role="tablist" aria-label={tr('Sign-in method', 'সাইন ইনের পদ্ধতি')} className="grid grid-cols-2 gap-2">
        {(
          [
            { key: 'email', icon: Mail, label: tr('Email', 'ইমেইল') },
            { key: 'phone', icon: Phone, label: tr('Mobile number', 'মোবাইল নম্বর') },
          ] as const
        ).map(({ key, icon: Icon, label }) => {
          const active = method === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMethod(key);
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 h-11 px-3 rounded-xl border text-[0.8125rem] font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#FBF4F5] border-[#B86B77] text-[#231F20] shadow-[0_0_0_3px_rgba(184,107,119,0.1)]'
                  : 'bg-white border-[#E2D7CE] text-[#6F6561] hover:border-[#CDBDB1] hover:text-[#231F20]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 p-3.5 rounded-xl bg-[#FDF2F3] border border-[#EBC7CC] leading-relaxed"
        >
          <span className="w-8 h-8 shrink-0 rounded-full bg-[#FBE1E5] text-[#B3394A] flex items-center justify-center">
            <AlertCircle className="w-[18px] h-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#8E2F3C]">{error.title}</p>
            <p className="mt-0.5 text-[0.8125rem] text-[#9E3D47]">{error.message}</p>
            {error.suggestMode && error.suggestMode !== mode && (
              <button
                type="button"
                onClick={() => switchMode(error.suggestMode!)}
                className="mt-2 text-[0.8125rem] font-semibold text-[#B86B77] hover:text-[#9F5561] underline underline-offset-4 cursor-pointer"
              >
                {error.suggestMode === 'login'
                  ? tr('Sign in instead', 'সাইন ইন করুন')
                  : tr('Create a new account', 'নতুন অ্যাকাউন্ট তৈরি করুন')}
              </button>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {method === 'email' ? (
          <>
            {!isLogin && (
              <AuthField
                label={tr('Full name', 'পুরো নাম')}
                icon={User}
                invalid={error?.field === 'name'}
                required
                type="text"
                autoComplete="name"
                value={emailForm.name}
                onChange={(e) => setEmailForm({ ...emailForm, name: e.target.value })}
                placeholder={tr('Your full name', 'আপনার পুরো নাম')}
              />
            )}
            <AuthField
              label={isLogin ? tr('Email or mobile number', 'ইমেইল অথবা মোবাইল নম্বর') : tr('Email address', 'ইমেইল ঠিকানা')}
              icon={Mail}
              required
              type={isLogin ? 'text' : 'email'}
              invalid={error?.field === 'email'}
              inputMode="email"
              autoComplete={isLogin ? 'username' : 'email'}
              value={emailForm.email}
              onChange={(e) => setEmailForm({ ...emailForm, email: e.target.value })}
              placeholder="you@gmail.com"
            />
            {!isLogin && (
              <AuthField
                label={tr('Mobile number (optional)', 'মোবাইল নম্বর (ঐচ্ছিক)')}
                icon={Phone}
                invalid={error?.field === 'phone'}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={emailForm.phone}
                onChange={(e) => setEmailForm({ ...emailForm, phone: e.target.value })}
                placeholder="01XXXXXXXXX"
              />
            )}
            <AuthField
              label={tr('Password', 'পাসওয়ার্ড')}
              icon={Lock}
              invalid={error?.field === 'password'}
              required
              minLength={isLogin ? undefined : 6}
              type={showPassword ? 'text' : 'password'}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={emailForm.password}
              onChange={(e) => setEmailForm({ ...emailForm, password: e.target.value })}
              placeholder={isLogin ? tr('Enter your password', 'পাসওয়ার্ড লিখুন') : tr('At least 6 characters', 'কমপক্ষে ৬ অক্ষর')}
              trailing={passwordToggle}
            />
          </>
        ) : (
          <>
            {!isLogin && (
              <AuthField
                label={tr('Full name', 'পুরো নাম')}
                icon={User}
                invalid={error?.field === 'name'}
                required
                type="text"
                autoComplete="name"
                value={phoneForm.name}
                onChange={(e) => setPhoneForm({ ...phoneForm, name: e.target.value })}
                placeholder={tr('Your full name', 'আপনার পুরো নাম')}
              />
            )}
            <AuthField
              label={tr('Mobile number', 'মোবাইল নম্বর')}
              icon={Phone}
              invalid={error?.field === 'phone'}
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phoneForm.phone}
              onChange={(e) => setPhoneForm({ ...phoneForm, phone: e.target.value })}
              placeholder="01XXXXXXXXX"
            />
            {!isLogin && (
              <AuthField
                label={tr('Email (optional)', 'ইমেইল (ঐচ্ছিক)')}
                icon={Mail}
                invalid={error?.field === 'email'}
                type="email"
                autoComplete="email"
                value={phoneForm.email}
                onChange={(e) => setPhoneForm({ ...phoneForm, email: e.target.value })}
                placeholder="you@gmail.com"
                hint={tr('For order updates by email. You still sign in with your number.', 'অর্ডারের আপডেট ইমেইলে পেতে চাইলে দিন। সাইন ইন হবে মোবাইল নম্বর দিয়েই।')}
              />
            )}
            <AuthField
              label={tr('Password', 'পাসওয়ার্ড')}
              icon={Lock}
              invalid={error?.field === 'password'}
              required
              minLength={isLogin ? undefined : 6}
              type={showPassword ? 'text' : 'password'}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={phoneForm.password}
              onChange={(e) => setPhoneForm({ ...phoneForm, password: e.target.value })}
              placeholder={isLogin ? tr('Enter your password', 'পাসওয়ার্ড লিখুন') : tr('At least 6 characters', 'কমপক্ষে ৬ অক্ষর')}
              trailing={passwordToggle}
            />
          </>
        )}

        <Button
          type="submit"
          variant="dark"
          size="lg"
          fullWidth
          disabled={busy}
          className="h-12 rounded-xl text-[0.9375rem] mt-6!"
        >
          {submitting === 'form'
            ? tr('Please wait…', 'একটু অপেক্ষা করুন…')
            : isLogin
            ? tr('Sign In', 'সাইন ইন')
            : tr('Create Account', 'অ্যাকাউন্ট তৈরি করুন')}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-[#6F6561]">
        {isLogin ? tr('New to Giftiq?', 'Giftiq-এ নতুন?') : tr('Already have an account?', 'আগেই অ্যাকাউন্ট আছে?')}{' '}
        <button
          type="button"
          onClick={() => switchMode(isLogin ? 'register' : 'login')}
          className="font-semibold text-[#B86B77] hover:text-[#9F5561] underline-offset-4 hover:underline cursor-pointer"
        >
          {isLogin ? tr('Create an account', 'অ্যাকাউন্ট তৈরি করুন') : tr('Sign in', 'সাইন ইন করুন')}
        </button>
      </p>
    </div>
  );
}
