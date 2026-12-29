# Kolhapur, price ingestion and mobile OTP login

## 1. Database (run once, in order, in the Supabase SQL Editor)
`003_india_cities.sql` (if not run yet) then `004_kolhapur_and_ingestion.sql`.
004 adds Kolhapur and nearby towns, 10 SAMPLE Kolhapur listings (7 bikes, 2 stays, 1 tent,
example.com links) and the tables/columns the ingestion code needs.

## 2. Where prices come from
| Source | What it gives | How |
|---|---|---|
| Google Places (official API) | Names, map links, location, rating. **No prices.** | `POST /api/cron/ingest` (weekly GitHub Action). Needs `GOOGLE_MAPS_API_KEY`. |
| Airbnb, MakeMyTrip, others | Prices | Only through their official affiliate/partner feeds or exports you are allowed to use, imported as CSV. There is no scraper: those sites forbid it and block it. |
| Your own quotes | Prices | CSV import (below). |

Google rows only enrich listings. A listing shows on the site once at least one provider has
a price for it. Google results are matched to your listings by name (same category), so a CSV
row for "Royal Enfield Classic 350" attaches to the Google-discovered place of the same name.
Check Google Maps Platform terms about storing and displaying Places data (attribution and
caching limits) before launch.

### CSV import (admin only)
Columns: `title, category, url, base_price` (required), plus `area, description, external_id,
taxes_and_fees, deposit, free_cancellation, cancellation_policy, rating, reviews, latitude,
longitude`. See `data/kolhapur-sample.csv`. While signed in as an admin, call:
```js
// Browser console on your site, dry run first
fetch("/api/admin/ingest", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ source: "my-partner", citySlug: "kolhapur", dryRun: true, csv: "<paste CSV text>" }),
}).then(r => r.json()).then(console.log);
```
Remove `dryRun` to write. `source` becomes the provider name shown in comparisons.

### Google Places discovery
Set `GOOGLE_MAPS_API_KEY`, then trigger `/api/cron/ingest?dryRun=1` with your `CRON_SECRET`
(or run the "Discover Kolhapur Places" GitHub Action manually).

## 3. Mobile OTP login (India)
The code is done (`/auth/login` defaults to Mobile OTP). Supabase needs an SMS provider:
1. Supabase Dashboard → Authentication → Sign In / Providers → **Phone**: enable it.
2. Connect an SMS provider (Twilio, Twilio Verify, MessageBird or Vonage).
3. India requires DLT registration of the sender ID and SMS template with the carriers;
   your SMS provider can guide you. Without it, OTP texts to Indian numbers may not deliver.
4. For testing without SMS, add test phone numbers and fixed OTPs in the same Phone settings.
Phone users have no email, so admin access for them must use `app_metadata.role = "admin"`.
