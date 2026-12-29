# Free login codes, mobile OTP and adding cities

## Free: 6-digit code by email (covers 100+ logins a day)
1. Create a free account at brevo.com (free plan: 300 emails/day). Verify a sender address
   (your own domain delivers far better than a free mailbox).
2. Brevo -> SMTP & API -> create an SMTP key.
3. Supabase -> Authentication -> Emails -> SMTP Settings: enable custom SMTP.
   Host `smtp-relay.brevo.com`, port `587`, your Brevo SMTP login and key.
4. Supabase -> Authentication -> Emails -> Templates: in BOTH "Magic Link" and "Confirm signup",
   put `Your Rental Hatke code is {{ .Token }}` in the body.
5. Supabase -> Authentication -> Rate Limits: raise emails per hour (default is 30) to e.g. 100.
Keys go only in the Supabase dashboard. Never put them in chat, code or git.

## Mobile OTP (paid per SMS)
No provider sends 100 real SMS a day to Indian numbers for free. Indian providers quote roughly
Rs 0.11-0.25 per SMS plus GST (about Rs 400-900 a month at 100/day) and most need DLT registration.
Connect a provider in Supabase (Phone provider or "Send SMS" hook), then set
`NEXT_PUBLIC_PHONE_OTP_ENABLED=true` to make Mobile OTP the default tab.
For testing without SMS, add test numbers with fixed codes in Supabase's Phone settings.

`OTA_PARTNER_API_URL` is NOT for OTP. It is for online-travel-agency price feeds; leave it blank
until a travel partner gives you one.

## Database
Run migrations 001 to 006 in order in the Supabase SQL Editor (006 adds the Kolhapur guide).

## Adding a city
1. Add it to `src/lib/cities.ts`.
2. Add the city, listings and prices in /admin.
3. Add its guide places to the `places` table (copy the pattern in 006_kolhapur_guide.sql).
