-- =============================================================================
-- Rental Hatke — 004: Kolhapur region + data-ingestion support
-- =============================================================================
-- Safe to re-run. Kolhapur listings below are SAMPLE data (example.com links) so the
-- Kolhapur pages work immediately; replace/extend them with real prices via the CSV
-- import or the Google Places + ingest endpoints (see docs/DATA-SOURCES.md).
-- =============================================================================

-- 1) Kolhapur region (city dropdown)
insert into public.cities (name, slug, state, is_active) values
  ('Kolhapur','kolhapur','Maharashtra',true),
  ('Panhala','panhala','Maharashtra',true),
  ('Ichalkaranji','ichalkaranji','Maharashtra',true),
  ('Radhanagari','radhanagari','Maharashtra',true),
  ('Gaganbawda','gaganbawda','Maharashtra',true),
  ('Amba','amba','Maharashtra',true),
  ('Jotiba (Wadi Ratnagiri)','jotiba-wadi-ratnagiri','Maharashtra',true),
  ('Sangli','sangli','Maharashtra',true),
  ('Satara','satara','Maharashtra',true)
on conflict (slug) do update set name = excluded.name, state = excluded.state;

-- 2) Ingestion support: extra listing columns + run log
alter table public.listings
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists google_place_id text,
  add column if not exists google_maps_url text;

create unique index if not exists listings_google_place_id_key
  on public.listings (google_place_id) where google_place_id is not null;

create table if not exists public.ingest_runs (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  city_slug text not null,
  status text not null default 'ok' check (status in ('ok','partial','error')),
  rows_seen int not null default 0,
  listings_created int not null default 0,
  listings_matched int not null default 0,
  prices_written int not null default 0,
  error text,
  created_at timestamptz not null default now()
);
-- Service role only: RLS on with no policies means no public access.
alter table public.ingest_runs enable row level security;

-- 3) Sample providers
insert into public.providers (name, slug, adapter_key, website_url) values
  ('Kolhapur Rides','kolhapur-rides','manual','https://example.com/kolhapur-rides'),
  ('WheelsDeal','wheelsdeal','manual','https://example.com/wheelsdeal'),
  ('KOP Bike Hub','kop-bike-hub','manual','https://example.com/kop-bike-hub'),
  ('KolhapurStays','kolhapur-stays','manual','https://example.com/kolhapur-stays'),
  ('Sahyadri Outdoors','sahyadri-outdoors','manual','https://example.com/sahyadri-outdoors')
on conflict (slug) do nothing;

-- 4) Sample listings
insert into public.listings (city_id, category_id, title, slug, area, description, amenities, max_guests, rating_avg, review_count)
select c.id, k.id, v.title, v.slug, v.area, v.description, v.amenities, v.guests, v.rating, v.reviews from (values
  ('kop-activa-6g-rajarampuri','Honda Activa 6G','bikes-scooters','Rajarampuri','Easy automatic scooter for city rides to Mahalaxmi Temple, Rankala and New Palace. Helmet included.',array['Helmet included','Automatic','Free pickup nearby','Full tank on pickup']::text[],2,4.5,86),
  ('kop-tvs-jupiter-tarabai-park','TVS Jupiter','bikes-scooters','Tarabai Park','Smooth, light scooter with under-seat storage. Good for errands and short city hops.',array['Helmet included','Automatic','Under-seat storage']::text[],2,4.4,51),
  ('kop-honda-shine-rajarampuri','Honda Shine 125','bikes-scooters','Rajarampuri','Reliable, fuel-efficient commuter bike. A comfortable pick for a full day around Kolhapur.',array['Helmet included','Fuel efficient','Pillion seat']::text[],2,4.5,64),
  ('kop-royal-enfield-classic-350','Royal Enfield Classic 350','bikes-scooters','Shahupuri','The classic highway cruiser for Panhala, Amba Ghat and Radhanagari rides.',array['Two helmets','Highway ready','Luggage rack option']::text[],2,4.7,112),
  ('kop-royal-enfield-himalayan-station','Royal Enfield Himalayan 411','bikes-scooters','Railway Station','Adventure tourer for ghat roads and long weekend trips. Pickup near Kolhapur railway station.',array['Two helmets','Adventure ready','Pickup at station']::text[],2,4.8,73),
  ('kop-bajaj-pulsar-ns200-mahadwar','Bajaj Pulsar NS200','bikes-scooters','Mahadwar Road','Sporty street bike with strong pickup. Popular with students for weekend rides.',array['Helmet included','Sporty','ABS']::text[],2,4.4,38),
  ('kop-ola-s1-pro-kasaba-bawada','Ola S1 Pro (Electric)','bikes-scooters','Kasaba Bawada','Quiet electric scooter for the city. Charged on pickup with a ride range suited to local trips.',array['Helmet included','Electric','Charged on pickup']::text[],2,4.3,27),
  ('kop-rankala-lake-view-homestay','Rankala Lake View Homestay','hotels-homestays','Rankala','Calm homestay near Rankala Lake with breakfast and secure two-wheeler parking.',array['Wi-Fi','AC','Breakfast','Two-wheeler parking']::text[],3,4.5,44),
  ('kop-panhala-fort-retreat','Panhala Fort Retreat Stay','hotels-homestays','Panhala','Quiet stay near Panhala Fort with hill views, a short ride from Kolhapur.',array['Hill view','Parking','Home-cooked meals']::text[],4,4.6,31),
  ('kop-2-person-trek-tent','2-Person Trek Tent','camping-gear','Shahupuri','Lightweight two-person tent for Panhala, Jotiba and Sahyadri weekend treks.',array['Rainfly','Pegs & poles','Carry bag']::text[],2,4.6,22)
) as v(slug, title, cat, area, description, amenities, guests, rating, reviews)
join public.cities c on c.slug = 'kolhapur'
join public.categories k on k.slug = v.cat
on conflict (slug) do nothing;

-- 5) Sample provider links + prices
drop table if exists _kop_quotes;
create temporary table _kop_quotes (listing_slug text, provider_slug text, ext_id text, url text, base numeric, taxes numeric, deposit numeric, free_cancel boolean, policy text);
insert into _kop_quotes values
  ('kop-activa-6g-rajarampuri','kolhapur-rides','KOP-1A','https://example.com/book/kolhapur-rides/kop-activa-6g-rajarampuri',399,20,1000,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-activa-6g-rajarampuri','wheelsdeal','KOP-1B','https://example.com/book/wheelsdeal/kop-activa-6g-rajarampuri',429,21,1000,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-activa-6g-rajarampuri','kop-bike-hub','KOP-1C','https://example.com/book/kop-bike-hub/kop-activa-6g-rajarampuri',449,22,1000,false,'Non-refundable after booking'),
  ('kop-tvs-jupiter-tarabai-park','wheelsdeal','KOP-2A','https://example.com/book/wheelsdeal/kop-tvs-jupiter-tarabai-park',379,19,1000,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-tvs-jupiter-tarabai-park','kop-bike-hub','KOP-2B','https://example.com/book/kop-bike-hub/kop-tvs-jupiter-tarabai-park',409,20,1000,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-honda-shine-rajarampuri','kolhapur-rides','KOP-3A','https://example.com/book/kolhapur-rides/kop-honda-shine-rajarampuri',449,22,1500,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-honda-shine-rajarampuri','kop-bike-hub','KOP-3B','https://example.com/book/kop-bike-hub/kop-honda-shine-rajarampuri',479,24,1500,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-honda-shine-rajarampuri','wheelsdeal','KOP-3C','https://example.com/book/wheelsdeal/kop-honda-shine-rajarampuri',499,25,1500,false,'Non-refundable after booking'),
  ('kop-royal-enfield-classic-350','wheelsdeal','KOP-4A','https://example.com/book/wheelsdeal/kop-royal-enfield-classic-350',1100,55,3000,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-royal-enfield-classic-350','kolhapur-rides','KOP-4B','https://example.com/book/kolhapur-rides/kop-royal-enfield-classic-350',1250,62,3000,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-royal-enfield-classic-350','kop-bike-hub','KOP-4C','https://example.com/book/kop-bike-hub/kop-royal-enfield-classic-350',1180,59,3000,false,'Non-refundable after booking'),
  ('kop-royal-enfield-himalayan-station','kop-bike-hub','KOP-5A','https://example.com/book/kop-bike-hub/kop-royal-enfield-himalayan-station',1600,80,5000,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-royal-enfield-himalayan-station','kolhapur-rides','KOP-5B','https://example.com/book/kolhapur-rides/kop-royal-enfield-himalayan-station',1750,88,5000,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-bajaj-pulsar-ns200-mahadwar','kolhapur-rides','KOP-6A','https://example.com/book/kolhapur-rides/kop-bajaj-pulsar-ns200-mahadwar',850,42,2500,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-bajaj-pulsar-ns200-mahadwar','wheelsdeal','KOP-6B','https://example.com/book/wheelsdeal/kop-bajaj-pulsar-ns200-mahadwar',920,46,2500,false,'Non-refundable after booking'),
  ('kop-ola-s1-pro-kasaba-bawada','wheelsdeal','KOP-7A','https://example.com/book/wheelsdeal/kop-ola-s1-pro-kasaba-bawada',550,28,2000,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-ola-s1-pro-kasaba-bawada','kop-bike-hub','KOP-7B','https://example.com/book/kop-bike-hub/kop-ola-s1-pro-kasaba-bawada',600,30,2000,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-rankala-lake-view-homestay','kolhapur-stays','KOP-8A','https://example.com/book/kolhapur-stays/kop-rankala-lake-view-homestay',1800,216,0,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-rankala-lake-view-homestay','kop-bike-hub','KOP-8B','https://example.com/book/kop-bike-hub/kop-rankala-lake-view-homestay',1950,234,0,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-panhala-fort-retreat','kolhapur-stays','KOP-9A','https://example.com/book/kolhapur-stays/kop-panhala-fort-retreat',2400,288,0,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-panhala-fort-retreat','kop-bike-hub','KOP-9B','https://example.com/book/kop-bike-hub/kop-panhala-fort-retreat',2550,306,0,false,'Non-refundable after booking'),
  ('kop-2-person-trek-tent','sahyadri-outdoors','KOP-10A','https://example.com/book/sahyadri-outdoors/kop-2-person-trek-tent',650,32,500,true,'Free cancellation up to 12 hrs before pickup'),
  ('kop-2-person-trek-tent','wheelsdeal','KOP-10B','https://example.com/book/wheelsdeal/kop-2-person-trek-tent',720,36,500,true,'Free cancellation up to 12 hrs before pickup');

insert into public.provider_listings (listing_id, provider_id, external_id, affiliate_url)
select l.id, p.id, q.ext_id, q.url from _kop_quotes q
join public.listings l on l.slug = q.listing_slug join public.providers p on p.slug = q.provider_slug
on conflict (listing_id, provider_id) do nothing;

insert into public.price_snapshots (provider_listing_id, base_price, taxes_and_fees, total_price, deposit, cancellation_policy, free_cancellation)
select pl.id, q.base, q.taxes, q.base + q.taxes, q.deposit, q.policy, q.free_cancel from _kop_quotes q
join public.listings l on l.slug = q.listing_slug join public.providers p on p.slug = q.provider_slug
join public.provider_listings pl on pl.listing_id = l.id and pl.provider_id = p.id
where not exists (select 1 from public.price_snapshots ps where ps.provider_listing_id = pl.id);

-- 6) Rental policies for the bikes
insert into public.rental_policies (listing_id, deposit_amount, deposit_notes, damage_policy, fuel_policy, km_limit, id_requirements)
select l.id, d.deposit, 'Refundable security deposit, returned on safe return.', 'Customer pays for damage as per the provider policy.', 'Return with the same fuel level as pickup.', '100 km per day', 'Valid driving licence + Aadhaar or college ID' from (values
  ('kop-activa-6g-rajarampuri',1000),
  ('kop-tvs-jupiter-tarabai-park',1000),
  ('kop-honda-shine-rajarampuri',1500),
  ('kop-royal-enfield-classic-350',3000),
  ('kop-royal-enfield-himalayan-station',5000),
  ('kop-bajaj-pulsar-ns200-mahadwar',2500),
  ('kop-ola-s1-pro-kasaba-bawada',2000)
) as d(slug, deposit) join public.listings l on l.slug = d.slug
on conflict (listing_id) do nothing;

drop table if exists _kop_quotes;
