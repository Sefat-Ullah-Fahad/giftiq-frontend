# Giftiq Frontend (Next.js)

The customer site and admin panel for Giftiq. It talks to the Express + PostgreSQL API in `../backend`.

## Run locally

**Prerequisites:** Node.js 20+, and the backend running (see `../backend/README.md`).

1. Install dependencies: `npm install`
2. Fill in `frontend/.env` (each value is explained inside the file):
   - `NEXT_PUBLIC_API_URL`: the backend URL, e.g. `http://localhost:5000`
   - `NEXT_PUBLIC_FIREBASE_*`: the Firebase Web app config (same Firebase project as the backend)
   - Optional, for SEO and tracking:
     - `NEXT_PUBLIC_SITE_URL`: the public address of the site, e.g. `https://giftiq.com.bd`. Used in the sitemap, robots.txt, canonical links and link previews. If it is empty, Vercel's production domain is used.
     - `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`: the `content` value of Google Search Console's HTML-tag check.
     - `NEXT_PUBLIC_GA_MEASUREMENT_ID`: the Google Analytics 4 ID (`G-…`). Analytics stays off while it is empty.
3. Start the dev server: `npm run dev` → http://localhost:3000

All data comes from the backend; nothing is stored in the browser's localStorage and there is no demo mode. `NEXT_PUBLIC_API_URL` and all Firebase values are required.

## Scripts

- `npm run dev`: development server
- `npm run build` then `npm start`: production build and server
- `npm run lint`: TypeScript type-check
