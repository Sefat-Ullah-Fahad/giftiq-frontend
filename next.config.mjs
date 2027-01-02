const isDev = process.env.NODE_ENV !== 'production';

/** Origin of a URL from env, or '' when it is missing or invalid. */
function originOf(value) {
  try {
    return value ? new URL(value).origin : '';
  } catch {
    return '';
  }
}

const apiOrigin = originOf(process.env.NEXT_PUBLIC_API_URL);
const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
  ? `https://${process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN}`
  : '';

// Content-Security-Policy: only our own scripts, our API and Firebase sign-in may run or be called.
// Next.js needs inline scripts for hydration ('unsafe-inline'); dev mode also needs 'unsafe-eval'.
// Google Analytics is allowed only when it is switched on (NEXT_PUBLIC_GA_MEASUREMENT_ID).
const gaEnabled = Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim());
const gaScript = gaEnabled ? ' https://www.googletagmanager.com' : '';
const gaConnect = gaEnabled
  ? 'https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com'
  : '';

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://apis.google.com${gaScript}${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  [
    "connect-src 'self'",
    apiOrigin,
    'https://identitytoolkit.googleapis.com',
    'https://securetoken.googleapis.com',
    'https://www.googleapis.com',
    'https://firebaseinstallations.googleapis.com',
    gaConnect,
    // Dev only: the hot-reload websocket. The API origin above comes from NEXT_PUBLIC_API_URL.
    isDev ? 'ws:' : '',
  ]
    .filter(Boolean)
    .join(' '),
  ['frame-src', authDomain, 'https://accounts.google.com'].filter(Boolean).join(' '),
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  // Old links keep working: the categories page was removed and the shop moved to /products.
  async redirects() {
    // The shop page now lives at /products; the query (e.g. ?category=) is passed along.
    return [
      { source: '/categories', destination: '/products', permanent: true },
      { source: '/shop', destination: '/products', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-DNS-Prefetch-Control', value: 'off' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
        ],
      },
    ];
  },
  // Extra hostnames allowed to open the dev server (comma-separated in ALLOWED_DEV_ORIGINS).
  allowedDevOrigins: (process.env.ALLOWED_DEV_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
