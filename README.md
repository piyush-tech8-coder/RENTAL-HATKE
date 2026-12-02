# Rental Hatke (Pune MVP)

**Rental Hatke** is a BuyHatke-style rental price comparison platform for **Pune**. It lets users compare total rental prices (including taxes, deposits, and cancellation policies) across verified providers on one page, explore a local Pune food & places guide, and claim student discounts at local shops.

---

## Design system

Warm cream paper (`#fff8ee`), grape ink (`#241b4b`), coral action (`#e8441a`), and sunny/mint/grape accents paired with **Hanken Grotesk** (`@fontsource-variable/hanken-grotesk`). Tokens, gradients, and motion utilities live in `src/app/globals.css`.

## Tech Stack (Free Tier)

| Layer | Technology | Purpose |
| --- | --- | --- |
| Framework | **Next.js 16 (App Router)** + **React 19** + **TypeScript** | Full-stack SSR, Cache Components (`Suspense` + `connection()`), Route Handlers, SEO |
| Styling | **Tailwind CSS v4** + **Lucide React** | Mobile-first responsive UI & crisp icons |
| Database / Auth / Storage | **Supabase** (`@supabase/supabase-js` + `@supabase/ssr`) | Postgres with RLS, Auth, Public `guide-media` Storage bucket |
| Hosting | **Vercel** | Free-tier deployment |
| Scheduled Jobs | **GitHub Actions** (Phase 8) | Periodic price snapshot refresh via provider adapters |

---

## Current Status: Phase 9 — SEO, Trust Pages, Error States & Admin Dashboard

### Files Created / Modified in Phase 9

| File | Framework / Tool | What Was Implemented |
| --- | --- | --- |
| [`src/app/layout.tsx`](src/app/layout.tsx) | **Next.js Metadata API** | Configures `metadataBase` (`NEXT_PUBLIC_SITE_URL`), title template, and default OpenGraph tags. |
| [`src/app/robots.ts`](src/app/robots.ts) | **Next.js MetadataRoute** | Generates `/robots.txt`, disallowing `/account/`, `/admin/`, `/auth/`, and `/api/`, and pointing to `/sitemap.xml`. |
| [`src/app/sitemap.ts`](src/app/sitemap.ts) | **Next.js MetadataRoute** | Dynamically generates `/sitemap.xml` covering public routes plus active `/listings/[slug]` and `/guide/[slug]` pages. |
| [`src/app/about/page.tsx`](src/app/about/page.tsx), [`src/app/disclosure/page.tsx`](src/app/disclosure/page.tsx), [`src/app/contact/page.tsx`](src/app/contact/page.tsx) | **Next.js App Router** | Trust & transparency pages (About, Affiliate Disclosure, and Contact). |
| [`src/app/error.tsx`](src/app/error.tsx), [`src/app/global-error.tsx`](src/app/global-error.tsx), [`src/app/not-found.tsx`](src/app/not-found.tsx), [`src/app/loading.tsx`](src/app/loading.tsx) | **Next.js 16 App Router Error/Loading Conventions** | Segment error boundaries using Next.js 16 `retry()`, root `global-error.tsx`, 404 page, and route loading skeletons (`search`, `account`). |
| [`src/lib/auth/admin.ts`](src/lib/auth/admin.ts) | **Supabase Auth + `ADMIN_EMAILS`** | Server-only admin authorization check (`app_metadata.role === "admin"` or `ADMIN_EMAILS` allowlist). |
| [`src/app/admin/page.tsx`](src/app/admin/page.tsx), [`src/components/admin/AdminActions.tsx`](src/components/admin/AdminActions.tsx), [`src/app/api/admin/refresh/route.ts`](src/app/api/admin/refresh/route.ts) | **Next.js App Router + Supabase Admin** | Auth-protected `/admin` dashboard displaying live Service Role row counts across all core tables plus working Dry-Run & Live Price Refresh triggers. |

### How to Run and Test Phase 9

1. **Configure Admin Access in `.env.local`:**
   ```env
   ADMIN_EMAILS=you@example.com
   ```
   (Or set `app_metadata.role = "admin"` on your user in Supabase Auth.)
2. **Verify SEO & Trust Routes:**
   - Visit `/robots.txt`, `/sitemap.xml`, `/about`, `/disclosure`, and `/contact`.
3. **Verify `/admin` Access Control:**
   - Unauthenticated requests to `/admin` redirect to `/auth/login?next=/admin`.
   - Non-admin users receive an **Admin Access Denied** view; authorized admins see live Supabase counts and can trigger Dry-Run or Live Price Refreshes.

---

## Phase 8 — Provider Adapters & 6-Hour Scheduled Refresh (Completed)

### Files Created / Modified in Phase 8

| File | Framework / Tool | What Was Implemented |
| --- | --- | --- |
| [`src/lib/providers/types.ts`](src/lib/providers/types.ts) | **TypeScript Interface** | Defines `ProviderAdapter` (`getPrices(listings)`), `ProviderListingInput`, and `AdapterPriceQuote` so all prices enter strictly from manual entries or official partner APIs/feeds (no scraping). |
| [`src/lib/providers/adapters/manual.ts`](src/lib/providers/adapters/manual.ts) | **TypeScript Adapter** | `manualAdapter` (`adapter_key = "manual"`) reads the latest verified manual rates in Supabase and stamps fresh verification snapshots without inventing prices. |
| [`src/lib/providers/adapters/http-feed.ts`](src/lib/providers/adapters/http-feed.ts) | **TypeScript HTTP Feed Adapters** | Production-ready `hotelsFeedAdapter`, `mobilityFeedAdapter`, and `genericFeedAdapter` (`ota-official-api`, `mobility-official-api`, `affiliate-feed`) plus `createHttpFeedAdapter()` factory for official partner APIs & affiliate feeds. |
| [`src/app/api/ingest/prices/route.ts`](src/app/api/ingest/prices/route.ts) | **Next.js Route Handler** | Push-based `POST /api/ingest/prices` endpoint (`CRON_SECRET` protected) for partner webhooks, scripts, or Google Sheets. |
| [`scripts/import-catalog.mjs`](scripts/import-catalog.mjs) + [`data/catalog-template.csv`](data/catalog-template.csv) | **Node CLI Importer** | Bulk CSV/JSON importer (`npm run import:catalog`) for cities, listings, providers, and price snapshots; see [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md). |
| [`supabase/migrations/003_india_cities.sql`](supabase/migrations/003_india_cities.sql) | **PostgreSQL Migration** | Idempotent migration adding 132 Indian cities & tourist destinations. |
| [`src/lib/providers/registry.ts`](src/lib/providers/registry.ts) | **Next.js Server Orchestrator + Supabase Admin** | Maps `providers.adapter_key` to its adapter (`getProviderAdapter()`), executes `runPriceRefresh()`, inserts new `price_snapshots`, updates `last_triggered_at` on triggered `price_alerts`, and simulates safely in offline preview mode. |
| [`src/app/api/cron/refresh/route.ts`](src/app/api/cron/refresh/route.ts) | **Next.js Route Handler + Node `crypto`** | Secured `GET`/`POST /api/cron/refresh` endpoint verifying `CRON_SECRET` (`timingSafeEqual`), supporting `?dryRun=1` and `?provider=<slug>` parameters. |
| [`.github/workflows/refresh-prices.yml`](.github/workflows/refresh-prices.yml) | **GitHub Actions YAML** | Scheduled workflow running every 6 hours (`0 */6 * * *`) plus manual `workflow_dispatch` trigger calling `${SITE_URL}/api/cron/refresh` with `CRON_SECRET`. |

### How to Run and Test Phase 8

1. **Set `CRON_SECRET` in `.env.local`:**
   ```env
   CRON_SECRET=your-long-random-secret
   ```
2. **Start the dev server and trigger a dry-run refresh:**
   ```bash
   npm run dev
   ```
   Then run (PowerShell):
   ```powershell
   Invoke-RestMethod -Method POST -Uri "http://localhost:3000/api/cron/refresh?dryRun=1" -Headers @{ Authorization = "Bearer your-long-random-secret" }
   ```
   Confirm `401` is returned without the header and a structured JSON summary (`providersProcessed`, `results`) is returned with the valid token.
3. **Run live refresh (once Supabase keys + Phase 2 SQL are active):**
   Call `POST /api/cron/refresh` without `?dryRun=1` — new rows are inserted into `public.price_snapshots` and matching active `price_alerts` update `last_triggered_at`.
4. **Configure GitHub Actions for Vercel production:**
   In GitHub **Settings → Secrets and variables → Actions**, add:
   - `SITE_URL` (e.g. `https://rental-hatke.vercel.app`)
   - `CRON_SECRET` (same secret configured in Vercel Environment Variables)

---

## Phase 7 — Accounts, Saved Listings & Price Alerts (Completed)

### Files Created / Modified in Phase 7

| File | Framework / Library | What Was Implemented |
| --- | --- | --- |
| [`src/app/auth/callback/route.ts`](src/app/auth/callback/route.ts) | **Next.js Route Handler + `@supabase/ssr`** | Exchanges Supabase PKCE auth codes (`exchangeCodeForSession`) for Magic Link and email confirmation sign-ins, with open-redirect protection. |
| [`src/components/auth/LoginForm.tsx`](src/components/auth/LoginForm.tsx) | **React Client Component + `@supabase/ssr` Browser Client** | Email + Password Sign In, Create Account, and Passwordless Magic Link UI with graceful fallback notice when Supabase keys are not connected yet. |
| [`src/app/auth/login/page.tsx`](src/app/auth/login/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`)** | `/auth/login` page that redirects already authenticated users and renders `LoginForm`. |
| [`src/lib/data/account.ts`](src/lib/data/account.ts) | **Next.js Server Data Layer + `@supabase/ssr`** | Queries `saved_listings`, `price_alerts`, and `coupon_redemptions` strictly via the user-scoped Supabase client so PostgreSQL RLS enforces `auth.uid() = user_id`. Also exposes `getListingUserPreferences()`. |
| [`src/app/api/saved/route.ts`](src/app/api/saved/route.ts) | **Next.js Route Handler + `@supabase/ssr`** | RLS-enforced `POST` and `DELETE` endpoints to bookmark or unbookmark a listing for the signed-in user. |
| [`src/app/api/alerts/route.ts`](src/app/api/alerts/route.ts) | **Next.js Route Handler + `@supabase/ssr`** | RLS-enforced `POST`, `PATCH`, and `DELETE` endpoints to create/update target price alerts, pause/resume alerts, and delete them. |
| [`src/components/listing/ListingActions.tsx`](src/components/listing/ListingActions.tsx) | **React Client Component + Lucide** | Interactive **Save Listing** and **Set Price Alert** controls wired directly into `/listings/[slug]`. |
| [`src/app/listings/[slug]/page.tsx`](src/app/listings/[slug]/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`)** | Updated listing detail page to load user preferences and render `ListingActions`. |
| [`src/components/account/AccountDashboard.tsx`](src/components/account/AccountDashboard.tsx) | **React Client Component + `next/image` + Lucide** | Account dashboard displaying **Saved Listings**, **Price Alerts** (with `Target Reached` badge when cheapest price <= target), **My Student Coupons**, and **Sign Out**. |
| [`src/app/account/page.tsx`](src/app/account/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`)** | `/account` page showing either the signed-in user's RLS-protected dashboard or a sign-in prompt. |
| [`src/components/layout/Header.tsx`](src/components/layout/Header.tsx) | **React Client Component + `@supabase/ssr`** | Updated header auth button to show the signed-in user pill linking to `/account` alongside live `onAuthStateChange` updates. |

### How to Run and Test Phase 7

1. **Start the development server:**
   ```bash
   npm run dev
   ```
2. **Test Email Sign-In ([http://localhost:3000/auth/login](http://localhost:3000/auth/login)):**
   - With Supabase keys configured in `.env.local` and Phase 2 SQL executed, create an account or sign in via Email + Password or Magic Link.
   - Confirm the Header updates from **Sign in** to your account pill (`@username`) and redirects to `/account`.
3. **Test Saving & Price Alerts on a Listing ([http://localhost:3000/listings/kp-lane7-boutique-studio](http://localhost:3000/listings/kp-lane7-boutique-studio)):**
   - Click **Save Listing** and verify it turns to **Saved**.
   - Click **Set Price Alert**, enter a target price in `₹`, and save.
4. **Verify RLS Isolation ([http://localhost:3000/account](http://localhost:3000/account)):**
   - Confirm your saved listings, price alerts, and claimed student coupons appear under `/account`.
   - Sign in with a second email account to confirm it sees only its own rows (zero cross-user leakage).

---

## Phase 6 — Student Discounts, QR Coupons & Shop Verification (Completed)

### Files Created / Modified in Phase 6

| File | Framework / Library | What Was Implemented |
| --- | --- | --- |
| [`src/lib/utils/qrcode.ts`](src/lib/utils/qrcode.ts) | **TypeScript (ISO 18004 QR Encoder)** | Zero-dependency QR Code matrix generator (Versions 1–6, ECC-M, Byte mode, Reed-Solomon + mask scoring) for scannable student discount passes. |
| [`src/lib/data/discounts.ts`](src/lib/data/discounts.ts) | **Next.js Server Data Layer + `@supabase/ssr`** | Loads active Pune `shops` + `offers`, checks the logged-in user session, fetches the student's `coupon_redemptions`, and exposes safe shop options (without `owner_pin_hash`) for `/discounts/verify`. |
| [`src/app/api/discounts/claim/route.ts`](src/app/api/discounts/claim/route.ts) | **Next.js Route Handler + `@supabase/ssr`** | Authenticated `POST` endpoint that checks offer validity & `max_redemptions`, prevents duplicate claims per offer, and inserts a new `claimed` row into `coupon_redemptions` under RLS. |
| [`src/app/api/discounts/verify/route.ts`](src/app/api/discounts/verify/route.ts) | **Next.js Route Handler + Supabase Admin + Node `crypto`** | Shop-owner `POST` endpoint that checks the shop's SHA-256 `owner_pin_hash` (`timingSafeEqual`), validates coupon ownership/expiration/double-use, and updates `coupon_redemptions` to `redeemed`. Includes offline preview fallback for demo PIN `1234`. |
| [`src/components/discounts/CouponQRCode.tsx`](src/components/discounts/CouponQRCode.tsx) | **React Client Component + SVG + Lucide** | Displays the student's coupon code, copy-to-clipboard button, status badge (`Ready to Redeem` / `Redeemed` / `Demo Pass`), and scannable SVG QR code pointing to `/discounts/verify`. |
| [`src/components/discounts/DiscountsClient.tsx`](src/components/discounts/DiscountsClient.tsx) | **React Client Component + Lucide** | Interactive Student Discounts hub showing auth status, partner shops, active offers, **Claim Coupon & QR Code** flow (plus Demo Pass preview when signed out/offline). |
| [`src/app/discounts/page.tsx`](src/app/discounts/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`)** | `/discounts` page listing Pune partner shops, offers, and student QR coupon claiming. |
| [`src/components/discounts/VerifyCouponForm.tsx`](src/components/discounts/VerifyCouponForm.tsx) | **React Client Component + Lucide** | Shop-owner portal form with shop selector, coupon code input (pre-filled from QR scan URL params), shop PIN check, **Check Validity** / **Verify & Mark Redeemed** actions, and shift redemption log. |
| [`src/app/discounts/verify/page.tsx`](src/app/discounts/verify/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`)** | `/discounts/verify` shop-owner code check page linked from the footer and from every student QR code. |

### How to Run and Test Phase 6

1. **Start the development server:**
   ```bash
   npm run dev
   ```
2. **Test Student Coupon & QR Generation ([http://localhost:3000/discounts](http://localhost:3000/discounts)):**
   - Click **Preview Coupon & QR Code** (offline/logged-out preview) or **Claim Coupon & QR Code** (when signed in with Supabase Auth in Phase 7).
   - Confirm a unique coupon code and scannable SVG QR code appear inside the offer card, and test the **Copy** button.
3. **Test Shop-Owner Verification ([http://localhost:3000/discounts/verify](http://localhost:3000/discounts/verify)):**
   - Click **Open in Shop Partner Check →** directly from a claimed QR card so the shop and coupon code pre-fill automatically.
   - Enter demo PIN **`1234`** (the SHA-256 hashed PIN seeded for all 4 Pune partner shops in `002_seed_pune.sql`).
   - Click **Check Validity** and **Verify & Mark Redeemed** — verify status updates cleanly (and persists in `public.coupon_redemptions` when Supabase keys + migrations are active).

---

## Phase 5 — Pune Local Guide & Student Discount Shops (Completed)

### Files Created / Modified in Phase 5

| File | Framework / Library | What Was Implemented |
| --- | --- | --- |
| [`src/lib/supabase/config.ts`](src/lib/supabase/config.ts) | **TypeScript / Supabase Config** | Added `isSupabaseAdminConfigured()` and `getGuideMediaUrl()` to resolve public URLs from the Supabase Storage `guide-media` bucket. |
| [`src/lib/data/guide-fallback.ts`](src/lib/data/guide-fallback.ts) | **TypeScript** | Preview dataset matching `002_seed_pune.sql`: 6 Pune guide places (`food`, `cafe`, `attraction`, `viewpoint`) and 4 partner shops with active student offers. |
| [`src/lib/data/guide.ts`](src/lib/data/guide.ts) | **Next.js Server Data Layer + `@supabase/ssr`** | Fetches `places`, `shops`, and `offers` from Supabase by city slug (falling back to preview data), hydrates Supabase Storage URLs, and links nearby discount shops to each place. |
| [`src/components/guide/GuideImage.tsx`](src/components/guide/GuideImage.tsx) | **React Client Component + `next/image`** | Loads guide & shop photos from Supabase Storage (`guide-media`) with a clean gradient fallback if Storage objects aren't uploaded yet. |
| [`src/components/guide/ShopDiscountCard.tsx`](src/components/guide/ShopDiscountCard.tsx) | **React Server/Shared Component + Lucide** | Displays a partner shop offering student discounts (type, city/area, address, Google Maps link, Storage photo, and active student offers). |
| [`src/app/guide/page.tsx`](src/app/guide/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`)** | `/guide` directory with place-type filter pills (`Food`, `Cafes`, `Attractions`, `Viewpoints`), grouped place cards, map links, and an integrated **Shops Offering Student Discounts** section. |
| [`src/app/guide/[slug]/page.tsx`](src/app/guide/[slug]/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`)** | Individual Pune place page showing city/area, budget, Supabase Storage photo, description, Google Maps CTA, rental search shortcut, and nearby discount shops. |
| [`src/app/guide/shops/page.tsx`](src/app/guide/shops/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`)** | Dedicated `/guide/shops` directory showcasing Pune partner cafes, camping stores, and bike shops offering student discounts. |

### How to Run and Test Phase 5

1. **Start the development server:**
   ```bash
   npm run dev
   ```
2. **Test the Pune Local Guide ([http://localhost:3000/guide](http://localhost:3000/guide)):**
   - Filter places by type (`Food & Local Eats`, `Cafes & Hangouts`, `Attractions & Forts`, `Viewpoints & Camping`).
   - Click **Open in Maps** on any place card or open a place detail page such as [http://localhost:3000/guide/vaishali-fc-road](http://localhost:3000/guide/vaishali-fc-road).
   - Verify the **Shops Offering Student Discounts** section renders both on `/guide` and at [http://localhost:3000/guide/shops](http://localhost:3000/guide/shops).
   - Once you upload images into the Supabase `guide-media` bucket (`places/...`, `shops/...`), they appear automatically.

---

## Phase 4 — Listing Detail Page & `/api/go` Click Tracking (Completed)

### Files Created / Modified in Phase 4

| File | Framework / Library | What Was Implemented |
| --- | --- | --- |
| [`src/app/api/go/route.ts`](src/app/api/go/route.ts) | **Next.js Route Handler + Supabase Admin** | Looks up `provider_listings` + `providers`, generates a unique `sub_id`, logs a `click_event` row (with optional `user_id`, `referrer`, `user_agent`), appends `sub_id` to `affiliate_url`, and returns a 302 redirect. Also handles preview mode cleanly. |
| [`src/lib/data/listing.ts`](src/lib/data/listing.ts) | **Next.js Server Data Layer + `@supabase/ssr`** | Fetches full listing details, `latest_provider_prices`, `rental_policies` (deposit, damage, fuel, km limit, ID rules), and `reviews` from Supabase or preview fallback. |
| [`src/components/listing/PhotoGallery.tsx`](src/components/listing/PhotoGallery.tsx) | **React Client Component + `next/image`** | Responsive photo carousel with thumbnails and eager loading on the hero frame. |
| [`src/components/listing/PolicyBadge.tsx`](src/components/listing/PolicyBadge.tsx) | **React Component** | Reusable badge displaying key rental attributes (guest capacity, security deposit). |
| [`src/components/listing/ProviderPriceTable.tsx`](src/components/listing/ProviderPriceTable.tsx) | **React Component + Lucide** | Responsive price comparison table (desktop table + mobile cards) showing base price, taxes/fees, total INR price, **Cheapest** highlight, deposit, cancellation policy, `"updated X min ago"`, and standard `<a>` links to `/api/go?pl=...`. |
| [`src/app/listings/[slug]/page.tsx`](src/app/listings/[slug]/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`)** | Dynamic listing detail page displaying photos, amenities, rental rules, provider comparison table, and renter reviews. |

### How to Test Phase 4

1. Open [http://localhost:3000/listings/kp-lane7-boutique-studio](http://localhost:3000/listings/kp-lane7-boutique-studio) or [http://localhost:3000/listings/honda-activa-6g-fc-road](http://localhost:3000/listings/honda-activa-6g-fc-road).
2. Verify photos, amenities, **Rental Rules & Policies** (deposit, damage, fuel, km limit, ID), and the **Compare Provider Prices** table render cleanly on both mobile and desktop.
3. Click **Book on [Provider]** — confirm `/api/go?pl=...` redirects with a `sub_id` query parameter (and inserts a row into `public.click_events` when Supabase keys + migrations are active).

---

## Phase 3 — Search & Side-by-Side Comparison (Completed)

### Files Created / Modified in Phase 3

| File | Framework / Library | What Was Implemented |
| --- | --- | --- |
| [`public/images/placeholder-hotels-homestays.svg`](public/images/placeholder-hotels-homestays.svg) | **SVG Asset** | Clean vector illustration for Hotels & Homestays listings. |
| [`public/images/placeholder-bikes-scooters.svg`](public/images/placeholder-bikes-scooters.svg) | **SVG Asset** | Clean vector illustration for Bikes & Scooters listings. |
| [`public/images/placeholder-camping-gear.svg`](public/images/placeholder-camping-gear.svg) | **SVG Asset** | Clean vector illustration for Camping Gear listings. |
| [`src/lib/utils/format.ts`](src/lib/utils/format.ts) | **TypeScript / Intl API** | INR currency formatter (`formatINR`), relative freshness label (`formatUpdatedAgo`), and date-span unit calculator (`calculateUnits`). |
| [`src/lib/data/pune-fallback.ts`](src/lib/data/pune-fallback.ts) | **TypeScript** | Built-in Pune preview dataset (15 listings, 3 categories, 4 providers) used automatically when Supabase keys/SQL are not connected yet. |
| [`src/lib/data/rentals.ts`](src/lib/data/rentals.ts) | **Next.js Server Data Layer + `@supabase/ssr`** | Fetches `cities`, `categories`, `listings`, `latest_provider_prices`, and `providers` from Supabase (falling back cleanly to preview data), filters by price/rating/deposit/free cancellation/guests/keyword, and sorts by cheapest, savings, rating, or freshness. |
| [`src/components/search/SearchBar.tsx`](src/components/search/SearchBar.tsx) | **React Client Component + Next.js `useRouter` + Lucide** | Responsive search bar (City, Category, Start/End dates, Guests, optional keyword) routing to `/search`. |
| [`src/components/search/FilterSidebar.tsx`](src/components/search/FilterSidebar.tsx) | **React Client Component + Next.js `useSearchParams`** | URL-synced filters (Max Total Price, Minimum Rating, Security Deposit, Free Cancellation) and Sorting, with a collapsible mobile panel and desktop sidebar. |
| [`src/components/search/ComparisonCard.tsx`](src/components/search/ComparisonCard.tsx) | **React Component + `next/image` + Next.js `Link` + Lucide** | BuyHatke-style comparison card displaying all providers' total prices side by side, highlighting the **Cheapest** option, savings badge, tax breakdown, deposit/cancellation badges, `"updated X min ago"`, and links to `/listings/[slug]` and `/api/go`. |
| [`src/app/page.tsx`](src/app/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`) + Tailwind CSS** | Home page with the hero `SearchBar`, clickable Pune category cards, top savings comparisons, and Local Guide / Student Discount links. |
| [`src/app/search/page.tsx`](src/app/search/page.tsx) | **Next.js 16 App Router (`Suspense` + `connection()`)** | Dynamic `/search` comparison page with search bar, offline-preview/live-DB indicator, `FilterSidebar`, empty state, and `ComparisonCard` list. |

---

## Phase 2 — Database Schema, RLS & Pune Seed Data (Completed)

### Files Created / Modified in Phase 2

| File | Framework / Tool | What Was Implemented |
| --- | --- | --- |
| [`supabase/migrations/001_schema.sql`](supabase/migrations/001_schema.sql) | **PostgreSQL / Supabase SQL** | Creates all 15 relational tables (`cities`, `categories`, `providers`, `listings`, `provider_listings`, `price_snapshots`, `click_events`, `rental_policies`, `reviews`, `saved_listings`, `price_alerts`, `places`, `shops`, `offers`, `coupon_redemptions`), foreign keys, performance indexes, `latest_provider_prices` view (`security_invoker = true`), `set_updated_at()` trigger, and strict Row Level Security (RLS) policies. |
| [`supabase/storage.sql`](supabase/storage.sql) | **Supabase Storage SQL** | Creates the public `guide-media` Storage bucket and public read RLS policy for local guide and partner shop photos. |
| [`supabase/migrations/002_seed_pune.sql`](supabase/migrations/002_seed_pune.sql) | **PostgreSQL PL/pgSQL** | Idempotent Pune seed data: 1 city (`Pune`), 3 categories, 4 providers, 15 listings, 30 `provider_listings`, 60 `price_snapshots`, 15 `rental_policies`, 15 `reviews`, 6 `places`, 4 `shops` (demo PIN `1234` SHA-256 hashed), and 4 student `offers`. |
| [`supabase/verify.sql`](supabase/verify.sql) | **PostgreSQL / Supabase SQL** | Verification queries checking row counts, RLS status across all 15 tables, and a sample side-by-side price comparison query. |
| [`src/types/database.ts`](src/types/database.ts) | **TypeScript** | Strongly-typed interfaces matching all 15 Supabase tables and `latest_provider_prices`. |

---

## Phase 1 — Setup & Layout Shell (Completed)

### Files Created / Modified in Phase 1

| File | Framework / Library | What Was Implemented |
| --- | --- | --- |
| [`package.json`](package.json) | Node / npm / Next.js 16 | Project manifest named `rental-hatke` with `next`, `react`, `react-dom`, `@supabase/supabase-js`, `@supabase/ssr`, `lucide-react`, TypeScript, and Tailwind CSS v4. |
| [`next.config.ts`](next.config.ts) | Next.js 16 Config | Enables `cacheComponents: true`, `partialPrefetching: true`, and the Tailwind Turbopack CSS loader. |
| [`.gitignore`](.gitignore) | Git | Keeps `.env*` secrets ignored while allowing `.env.local.example` (`!.env.local.example`) to be committed safely. |
| [`.env.local.example`](.env.local.example) | Environment template | Safe template defining `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, and `CRON_SECRET`. |
| [`src/lib/supabase/client.ts`](src/lib/supabase/client.ts) | `@supabase/ssr` | Browser-side Supabase client (`createClient()`) for Client Components. |
| [`src/lib/supabase/server.ts`](src/lib/supabase/server.ts) | `@supabase/ssr` + `next/headers` | Server-side Supabase client (`createClient()`) wired to Next.js async `cookies()`. |
| [`src/lib/supabase/admin.ts`](src/lib/supabase/admin.ts) | `@supabase/supabase-js` | Server-only Service Role client (`createAdminClient()`) for trusted backend routes (`/api/go`, `/api/cron/refresh`). |
| [`src/proxy.ts`](src/proxy.ts) | Next.js 16 Proxy + `@supabase/ssr` | Refreshes Supabase auth session cookies on requests when Supabase env vars are configured. |
| [`src/lib/navigation.ts`](src/lib/navigation.ts) | TypeScript | Single source of truth for Header, MobileNav, and Footer navigation links. |
| [`src/app/globals.css`](src/app/globals.css) | Tailwind CSS v4 | Light-first marketplace theme tokens and zero-latency system font stacks. |
| [`src/components/layout/Header.tsx`](src/components/layout/Header.tsx) | React Client Component + Lucide | Sticky top bar with Rental Hatke brand mark, Pune badge, desktop nav, Student Perks pill, Sign-in CTA, and collapsible mobile menu drawer. |
| [`src/components/layout/MobileNav.tsx`](src/components/layout/MobileNav.tsx) | React Client Component + Lucide | Fixed bottom mobile tab bar hidden on `md:` and larger screens. |
| [`src/components/layout/Footer.tsx`](src/components/layout/Footer.tsx) | React Server Component (`"use cache"`) | Global footer with explore links, affiliate disclosure/trust links, and Pune MVP summary. |
| [`src/app/layout.tsx`](src/app/layout.tsx) | Next.js App Router Root Layout | Configures global metadata template and wraps all pages with `Header`, `<main>`, `Footer`, and `MobileNav`. |

---

## Code Quality Checks

Run after any change:
```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## Roadmap

- [x] **Phase 1** — Next.js setup, Supabase clients, Next.js 16 Proxy, Header/Footer/MobileNav, modern shell
- [x] **Phase 2** — Supabase SQL schema (15 tables, FKs, indexes, RLS) + Pune seed data + TypeScript DB types
- [x] **Phase 3** — Search & side-by-side price comparison UI (Home search bar, `/search` filters, sorting, cheapest highlight)
- [x] **Phase 4** — Listing detail page & `/api/go` affiliate click tracking
- [x] **Phase 5** — Pune Local Guide (places, food, Supabase Storage images, discount shops)
- [x] **Phase 6** — Student Discounts (coupon + QR generation & shop-owner verification)
- [x] **Phase 7** — Supabase email accounts, saved listings & price alerts
- [x] **Phase 8** — Provider adapter interface + GitHub Actions 6-hour refresh job
- [x] **Phase 9** — SEO, sitemap, trust pages, loading/error states, simple admin page
