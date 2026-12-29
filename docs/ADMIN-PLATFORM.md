# Admin platform (no code needed to add real data)

## One-time setup
1. Run `supabase/migrations/005_admin_platform_and_reviews.sql` in the Supabase SQL Editor
   (after 001 to 004). It adds vendor WhatsApp numbers, review photos and moderation, and the
   `listing-photos` and `review-photos` storage buckets.
2. Make yourself an admin: put your email in `ADMIN_EMAILS` in `.env.local`
   (comma separated for more people), or set `app_metadata.role = "admin"` for your user in
   Supabase Auth (needed if you sign in with a phone number).
3. Sign in and open **/admin**.

## Adding real data (day to day)
| Screen | What you do |
|---|---|
| **Cities** (`/admin/cities`) | Add a city or town, or hide one. |
| **Vendors** (`/admin/vendors`) | Add a local shop: name, WhatsApp number, website. |
| **Listings** (`/admin/listings`) | **New listing**: pick city and category, add title, area, features. Then upload photos and add each vendor's price. Add the same listing with two or three vendors and the site compares them automatically. |
| **Import CSV** (`/admin/import`) | Got a price list in a spreadsheet? Upload it, press **Preview**, then **Import for real**. A template can be downloaded on that page. |
| **Reviews** (`/admin/reviews`) | Approve or reject new reviews and their photos. Only approved ones are public. |

Updating a price: open the listing, pick the same vendor, enter the new price and save. The
old price stays in history, and the site always shows the newest one.

## Reviews with photos
Signed-in users (phone OTP or email) can rate a listing, write a comment and attach up to 3
photos (JPG, PNG or WebP, 5 MB each). One review per listing per user, 5 per day. Photos are
checked by their real file type, not just the filename. Reviews start as "pending" until you
approve them, and approved reviews update the listing's average rating (except Google-rated
listings).

## WhatsApp enquiry
If a vendor has a WhatsApp number, their row on the listing page gets a WhatsApp button with a
prefilled message. Only add a number after the vendor agrees it can be shown publicly.

## Tests
`npm test` runs the unit tests (CSV import, name matching, photo validation, input checks).
