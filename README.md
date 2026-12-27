# Giftiq Frontend (Next.js)

The customer site and admin panel for Giftiq. It talks to the Express + PostgreSQL API in `../backend`.

## Run locally

**Prerequisites:** Node.js 20+, and the backend running (see `../backend/README.md`).

1. Install dependencies: `npm install`
2. Fill in `frontend/.env` (each value is explained inside the file):
   - `NEXT_PUBLIC_API_URL`: the backend URL, e.g. `http://localhost:5000`
   - `NEXT_PUBLIC_FIREBASE_*`: the Firebase Web app config (same Firebase project as the backend)
3. Start the dev server: `npm run dev` → http://localhost:3000

If `NEXT_PUBLIC_API_URL` is empty, the site runs in demo mode and keeps all data in the browser's localStorage. If the Firebase values are empty, catalog data still loads from the backend, but login, checkout and the admin panel will not work.

## Scripts

- `npm run dev`: development server
- `npm run build` then `npm start`: production build and server
- `npm run lint`: TypeScript type-check
