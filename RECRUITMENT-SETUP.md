# Recruitment Setup (Neon Lakebase Postgres + Auth + Realtime + Cloudinary)

Career opportunities (`/career-opportunities`), shareable job circulars (`/career-opportunities/[id]`), and administration workspace (`/admin`) for **Anondo Housing Society**, powered by **Neon Lakebase Postgres**, **Managed Better Auth (`@neon/auth`)**, **Neon Realtime (`@neon/realtime`)**, and **Cloudinary Authenticated Storage**.

## 1. Environment Variables (`.env.local`)

Provisioned automatically via `neon deploy` (`neon.ts`) alongside Cloudinary credentials:

```dotenv
DATABASE_URL=postgresql://...-pooler.../neondb?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://.../neondb?sslmode=require
NEON_AUTH_BASE_URL=https://...neonauth.../neondb/auth
NEON_AUTH_JWKS_URL=https://...neonauth.../neondb/auth/.well-known/jwks.json
NEON_AUTH_COOKIE_SECRET=YOUR_32_PLUS_CHAR_SECRET
NEON_REALTIME_URL=wss://...
NEON_REALTIME_SECRET=nrt_live_1...
CLOUDINARY_CLOUD_NAME=YOUR_CLOUD_NAME
CLOUDINARY_API_KEY=YOUR_API_KEY
CLOUDINARY_API_SECRET=YOUR_API_SECRET
```

- **Postgres**: Production API routes and SSR use pooled `DATABASE_URL` (`pg.Pool` attached with `@vercel/functions`). During `npm run dev`, Neon hosts use the same URL over HTTPS so local networks do not need outbound port 5432. Non-Neon hosts still use `pg.Pool`. Schema migrations (`npm run db:migrate`) use direct `DATABASE_URL_UNPOOLED`.
- **Managed Better Auth**: Mounted at `/api/auth/[...path]` via `@neon/auth/next/server`, with admin API calls verified against `NEON_AUTH_JWKS_URL` and authorized against `public.recruitment_admins`.
- **Neon Realtime**: Server-sealed live queries (`/api/recruitment/live` and `/api/admin/live`) keep public job listings and admin application counts updated in real time over WebSocket.
- **Cloudinary**: CVs (`PDF`, `DOC`, `DOCX`, up to `3 MB`) are stored privately as `raw` + `authenticated` assets in `recruitment/cvs/` and accessed via 5-minute signed download links.

## 2. Schema & Migration

```bash
npm run db:migrate
```

## 3. Admin Access & Migrated Accounts

- Authorized admin emails live in `public.recruitment_admins` (e.g. `admin@anondohousing.com`).
- On first sign-in at `/admin/login` after migrating from Supabase Auth, enter `admin@anondohousing.com` to set your new Managed Better Auth password (minimum 12 characters). Subsequent visits sign in directly, and signed-in staff can rotate passwords anytime from **Change password** in `/admin`.

## 4. Verification

```bash
npm run build
npm run test:recruitment
```
