/**
 * Turns Firebase / backend / network errors from sign-in and sign-up into short,
 * plain-language messages (English + Bangla) that tell the customer what to do next.
 */

type Tr = (en: string, bn: string) => string;

export interface AuthContext {
  mode: 'login' | 'register';
  method: 'email' | 'phone' | 'google';
}

export interface FriendlyAuthError {
  title: string;
  message: string;
  /** Suggest switching between Sign In and Create Account. */
  suggestMode?: 'login' | 'register';
  /** Which field the problem is about, so the form can highlight it. */
  field?: 'name' | 'email' | 'phone' | 'password';
}

function errorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code: unknown }).code === 'string') {
    return (err as { code: string }).code;
  }
  return '';
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : typeof err === 'string' ? err : '';
}

export function friendlyAuthError(err: unknown, ctx: AuthContext, tr: Tr): FriendlyAuthError {
  const code = errorCode(err);
  const text = errorText(err);
  const lower = text.toLowerCase();
  const byPhone = ctx.method === 'phone';
  const idLabel = byPhone ? tr('mobile number', 'মোবাইল নম্বর') : tr('email', 'ইমেইল');

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        title: tr('Wrong details', 'তথ্য মিলছে না'),
        message: tr(
          `The ${idLabel} or password is not correct. Check them and try again. New here? Create an account first.`,
          `${idLabel} অথবা পাসওয়ার্ড সঠিক নয়। ঠিকমতো দেখে আবার চেষ্টা করুন। নতুন হলে আগে অ্যাকাউন্ট খুলুন।`
        ),
        suggestMode: 'register',
        field: 'password',
      };
    case 'auth/email-already-in-use':
      return {
        title: tr('Account already exists', 'অ্যাকাউন্ট আগে থেকেই আছে'),
        message: byPhone
          ? tr(
              'This mobile number already has an account. Please sign in with it instead.',
              'এই মোবাইল নম্বরে আগে থেকেই অ্যাকাউন্ট আছে। এই নম্বর দিয়ে সাইন ইন করুন।'
            )
          : tr(
              'This email already has an account. Please sign in instead, or use Google if you signed up with Google.',
              'এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে। সাইন ইন করুন, অথবা গুগল দিয়ে খুলে থাকলে গুগল বাটন ব্যবহার করুন।'
            ),
        suggestMode: 'login',
        field: byPhone ? 'phone' : 'email',
      };
    case 'auth/invalid-email':
      return {
        title: byPhone ? tr('Check the mobile number', 'মোবাইল নম্বর দেখুন') : tr('Check the email', 'ইমেইল দেখুন'),
        message: byPhone
          ? tr('Enter an 11-digit Bangladeshi number, e.g. 01712345678.', '১১ সংখ্যার বাংলাদেশি নম্বর দিন, যেমন: 01712345678।')
          : tr('This email address does not look right. Example: name@gmail.com', 'ইমেইল ঠিকানাটি সঠিক মনে হচ্ছে না। উদাহরণ: name@gmail.com'),
        field: byPhone ? 'phone' : 'email',
      };
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return {
        title: tr('Password is too weak', 'পাসওয়ার্ড দুর্বল'),
        message: tr('Use at least 6 characters. Mixing letters and numbers is safer.', 'কমপক্ষে ৬ অক্ষর দিন। অক্ষর ও সংখ্যা মিলিয়ে দিলে বেশি নিরাপদ।'),
        field: 'password',
      };
    case 'auth/missing-password':
      return {
        title: tr('Password needed', 'পাসওয়ার্ড দিন'),
        message: tr('Please enter your password.', 'দয়া করে পাসওয়ার্ড লিখুন।'),
        field: 'password',
      };
    case 'auth/too-many-requests':
      return {
        title: tr('Too many attempts', 'অনেকবার চেষ্টা করা হয়েছে'),
        message: tr(
          'For your safety, sign-in is paused for a few minutes. Please wait and try again.',
          'আপনার নিরাপত্তার জন্য কয়েক মিনিট সাইন ইন বন্ধ রাখা হয়েছে। একটু পরে আবার চেষ্টা করুন।'
        ),
      };
    case 'auth/user-disabled':
      return {
        title: tr('Account disabled', 'অ্যাকাউন্টটি বন্ধ'),
        message: tr('This account has been disabled, so it cannot be used to sign in.', 'এই অ্যাকাউন্টটি বন্ধ করা হয়েছে, তাই এটি দিয়ে সাইন ইন করা যাবে না।'),
      };
    case 'auth/network-request-failed':
      return {
        title: tr('No internet connection', 'ইন্টারনেট সংযোগ নেই'),
        message: tr('Check your internet connection and try again.', 'ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।'),
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return {
        title: tr('Google sign-in cancelled', 'গুগল সাইন ইন বাতিল হয়েছে'),
        message: tr('The Google window was closed before finishing. Tap the button to try again.', 'শেষ হওয়ার আগেই গুগল উইন্ডো বন্ধ হয়ে গেছে। আবার চেষ্টা করতে বাটনে চাপুন।'),
      };
    case 'auth/popup-blocked':
      return {
        title: tr('Pop-up was blocked', 'পপ-আপ ব্লক হয়েছে'),
        message: tr('Your browser blocked the Google window. Allow pop-ups for this site and try again.', 'ব্রাউজার গুগল উইন্ডো ব্লক করেছে। এই সাইটের জন্য পপ-আপ চালু করে আবার চেষ্টা করুন।'),
      };
    case 'auth/account-exists-with-different-credential':
      return {
        title: tr('Use your original sign-in', 'আগের পদ্ধতিতে সাইন ইন করুন'),
        message: tr('This email already has an account with a password. Sign in with your email and password.', 'এই ইমেইলে আগেই পাসওয়ার্ড দিয়ে অ্যাকাউন্ট খোলা হয়েছে। ইমেইল ও পাসওয়ার্ড দিয়ে সাইন ইন করুন।'),
        suggestMode: 'login',
      };
    case 'auth/operation-not-allowed':
    case 'auth/unauthorized-domain':
    case 'auth/configuration-not-found':
      return {
        title: tr('Sign-in unavailable', 'এখন সাইন ইন করা যাচ্ছে না'),
        message: tr('This sign-in option is not available right now. Please try another option.', 'এই পদ্ধতিতে এখন সাইন ইন করা যাচ্ছে না। অন্য কোনো পদ্ধতিতে চেষ্টা করুন।'),
      };
  }

  // Backend replies (plain messages from our API)
  if (lower.includes('unique value') || lower.includes('already uses this phone')) {
    return {
      title: tr('Already linked to another account', 'অন্য অ্যাকাউন্টে যুক্ত'),
      message: tr(
        'This mobile number or email is already used by another account. Sign in to that account, or use a different one.',
        'এই মোবাইল নম্বর বা ইমেইল দিয়ে আরেকটি অ্যাকাউন্ট খোলা আছে। সেই অ্যাকাউন্টে সাইন ইন করুন, অথবা অন্য নম্বর বা ইমেইল দিন।'
      ),
      suggestMode: 'login',
    };
  }
  if (lower.includes('already uses this email')) {
    return {
      title: tr('Email already in use', 'ইমেইলটি আগেই ব্যবহার হয়েছে'),
      message: tr('Another account already uses this email.', 'এই ইমেইল দিয়ে আরেকটি অ্যাকাউন্ট খোলা আছে।'),
      field: 'email',
    };
  }
  if (lower.includes('not configured')) {
    return {
      title: tr('Sign-in unavailable', 'এখন সাইন ইন করা যাচ্ছে না'),
      message: tr('Sign-in is not available right now. Please try again later.', 'এই মুহূর্তে সাইন ইন চালু নেই। একটু পরে আবার চেষ্টা করুন।'),
    };
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
    return {
      title: tr('Cannot reach the server', 'সার্ভারে পৌঁছানো যাচ্ছে না'),
      message: tr('Check your internet connection and try again in a moment.', 'ইন্টারনেট সংযোগ দেখে কিছুক্ষণ পর আবার চেষ্টা করুন।'),
    };
  }
  if (lower.includes('too many')) {
    return {
      title: tr('Too many attempts', 'অনেকবার চেষ্টা করা হয়েছে'),
      message: tr('There were too many sign-in tries from this network. Please wait a few minutes and try again.', 'এই নেটওয়ার্ক থেকে অল্প সময়ে অনেকবার সাইন ইনের চেষ্টা হয়েছে। কয়েক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।'),
    };
  }

  return {
    title: ctx.mode === 'register' ? tr('Could not create the account', 'অ্যাকাউন্ট তৈরি হয়নি') : tr('Could not sign in', 'সাইন ইন হয়নি'),
    message: tr('Something went wrong. Please try again in a moment.', 'কিছু একটা সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'),
  };
}

/** Checks the form before anything is sent, so simple mistakes are explained right away. */
export function validateAuthForm(
  values: { name?: string; email?: string; phone?: string; password: string },
  ctx: AuthContext,
  tr: Tr
): FriendlyAuthError | null {
  const isRegister = ctx.mode === 'register';
  const digits = (values.phone ?? '').replace(/\D/g, '');
  const bdPhoneOk = /^(?:88)?01[3-9]\d{8}$/.test(digits);

  if (isRegister && (values.name ?? '').trim().length < 2) {
    return {
      title: tr('Name needed', 'নাম দিন'),
      message: tr('Please enter your full name.', 'দয়া করে আপনার পুরো নাম লিখুন।'),
      field: 'name',
    };
  }

  if (ctx.method === 'phone') {
    if (!bdPhoneOk) {
      return {
        title: tr('Check the mobile number', 'মোবাইল নম্বর দেখুন'),
        message: tr('Enter an 11-digit Bangladeshi number starting with 01, e.g. 01712345678.', '01 দিয়ে শুরু ১১ সংখ্যার বাংলাদেশি নম্বর দিন, যেমন: 01712345678।'),
        field: 'phone',
      };
    }
  } else {
    const id = (values.email ?? '').trim();
    const looksLikePhone = !id.includes('@') && id.replace(/\D/g, '').length >= 10;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(id);
    if (!id || (!emailOk && !(ctx.mode === 'login' && looksLikePhone))) {
      return {
        title: tr('Check the email', 'ইমেইল দেখুন'),
        message:
          ctx.mode === 'login'
            ? tr('Enter your email (name@gmail.com) or mobile number.', 'আপনার ইমেইল (name@gmail.com) অথবা মোবাইল নম্বর লিখুন।')
            : tr('This email address does not look right. Example: name@gmail.com', 'ইমেইল ঠিকানাটি সঠিক মনে হচ্ছে না। উদাহরণ: name@gmail.com'),
        field: 'email',
      };
    }
    if (isRegister && digits && !bdPhoneOk) {
      return {
        title: tr('Check the mobile number', 'মোবাইল নম্বর দেখুন'),
        message: tr('The mobile number should be 11 digits starting with 01, or leave it empty.', 'মোবাইল নম্বর 01 দিয়ে শুরু ১১ সংখ্যার হতে হবে, অথবা ঘরটি খালি রাখুন।'),
        field: 'phone',
      };
    }
  }

  if (!values.password) {
    return {
      title: tr('Password needed', 'পাসওয়ার্ড দিন'),
      message: tr('Please enter your password.', 'দয়া করে পাসওয়ার্ড লিখুন।'),
      field: 'password',
    };
  }
  if (isRegister && values.password.length < 6) {
    return {
      title: tr('Password is too short', 'পাসওয়ার্ড ছোট'),
      message: tr('Use at least 6 characters.', 'কমপক্ষে ৬ অক্ষর দিন।'),
      field: 'password',
    };
  }
  return null;
}
