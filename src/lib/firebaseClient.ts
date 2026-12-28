'use client';

import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || '',
};

export const isFirebaseConfigured: boolean = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

function ensureFirebaseAuth(): Auth {
  if (!isFirebaseConfigured) {
    throw new Error(
      'Firebase Auth is not configured yet. Add NEXT_PUBLIC_FIREBASE_* values to frontend/.env and restart the frontend.'
    );
  }
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
  }
  return cachedAuth;
}

export async function getFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  if (!isFirebaseConfigured || typeof window === 'undefined') return null;
  const auth = ensureFirebaseAuth();
  const current = auth.currentUser;
  if (!current) return null;
  return current.getIdToken(forceRefresh);
}

export async function firebaseSignInWithGoogle(): Promise<User> {
  const auth = ensureFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function firebaseSignInWithEmail(email: string, password: string): Promise<User> {
  const auth = ensureFirebaseAuth();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function firebaseRegisterWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const auth = ensureFirebaseAuth();
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName?.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
  return cred.user;
}

/**
 * Emails a password reset link. The link opens Firebase's reset page, then returns the
 * customer to this site. Sent in the language the customer is using.
 */
export async function firebaseSendPasswordReset(email: string, languageCode: 'en' | 'bn'): Promise<void> {
  const auth = ensureFirebaseAuth();
  auth.languageCode = languageCode;
  const continueUrl = typeof window !== 'undefined' ? `${window.location.origin}/account` : undefined;
  try {
    await sendPasswordResetEmail(auth, email.trim(), continueUrl ? { url: continueUrl } : undefined);
  } catch (err) {
    // A domain not yet allowed in Firebase still gets the email, just without the "back to site" button
    const code = (err as { code?: string })?.code;
    if (code !== 'auth/unauthorized-continue-uri' && code !== 'auth/invalid-continue-uri') throw err;
    await sendPasswordResetEmail(auth, email.trim());
  }
}

export async function firebaseSignOut(): Promise<void> {
  if (!isFirebaseConfigured || typeof window === 'undefined') return;
  const auth = ensureFirebaseAuth();
  await signOut(auth);
}

export function subscribeToFirebaseAuth(callback: (user: User | null) => void): () => void {
  if (!isFirebaseConfigured || typeof window === 'undefined') {
    return () => undefined;
  }
  const auth = ensureFirebaseAuth();
  return onAuthStateChanged(auth, callback);
}
