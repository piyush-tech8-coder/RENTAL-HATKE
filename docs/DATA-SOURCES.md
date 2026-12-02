# Getting prices from other platforms into Rental Hatke

The site compares prices from the `price_snapshots` table. Every provider you add shows up
side by side on the comparison page. There are three official ways to fill that table.

## 1. Pull: partner API / affiliate feed (automatic, every 6 hours)
1. Join the partner's affiliate / API programme and get a URL + token.
2. Put them in `.env.local` (`OTA_PARTNER_API_URL`/`OTA_PARTNER_API_KEY` for hotels,
   `MOBILITY_API_URL`/`MOBILITY_API_KEY` for bikes & gear, or `AFFILIATE_FEED_URL`/`AFFILIATE_FEED_TOKEN`).
3. Create the provider with the matching `adapter_key` (`ota-official-api`, `mobility-official-api`,
   or `affiliate-feed`); the import script's `adapter_key` column does this.
4. GitHub Actions calls `/api/cron/refresh` every 6 hours and the adapter fetches new prices.
   Adapter code: `src/lib/providers/adapters/http-feed.ts`. If a partner's JSON differs from the
   documented shape, edit `mapRow()` in that file.

## 2. Push: send prices to your site
`POST /api/ingest/prices` with `Authorization: Bearer <CRON_SECRET>` and `{ "rows": [...] }`
(see the comment at the top of `src/app/api/ingest/prices/route.ts`). Use it from a partner's
webhook, a Google Sheet + Apps Script, or any script you control.

## 3. Bulk import: cities, listings and prices from a CSV
```bash
npm run import:catalog -- data/catalog-template.csv --dry-run   # validate only
npm run import:catalog -- data/catalog-template.csv             # write to Supabase
```
Add one row per provider price. Rows with the same city + title become one listing compared
across providers. New cities are created automatically.

## Cities
Run `supabase/migrations/003_india_cities.sql` once in the Supabase SQL Editor to add 132
Indian cities/destinations to the dropdown.

## Why there is no scraper
Airbnb, MakeMyTrip, Booking.com, BuyHatke etc. forbid automated scraping in their terms,
actively block it (the script would break within days), and their prices are personalised by
date, guests and login, so scraped numbers would often be wrong. Official affiliate programmes
(for example Booking.com, MakeMyTrip and Agoda affiliate programmes, or Travelpayouts) give
legal, stable data and pay you commission when users click through.
