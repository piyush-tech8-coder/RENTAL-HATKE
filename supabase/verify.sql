-- =============================================================================
-- Rental Hatke — Phase 2 Database Verification Queries
-- =============================================================================
-- Run this in the Supabase SQL Editor after running 001_schema.sql,
-- storage.sql, and 002_seed_pune.sql.
-- =============================================================================

-- 1. Verify row counts across seeded tables
select 'cities' as table_name, count(*) as row_count from public.cities
union all select 'categories', count(*) from public.categories
union all select 'providers', count(*) from public.providers
union all select 'listings', count(*) from public.listings
union all select 'provider_listings', count(*) from public.provider_listings
union all select 'price_snapshots', count(*) from public.price_snapshots
union all select 'latest_provider_prices (view)', count(*) from public.latest_provider_prices
union all select 'rental_policies', count(*) from public.rental_policies
union all select 'reviews', count(*) from public.reviews
union all select 'places', count(*) from public.places
union all select 'shops', count(*) from public.shops
union all select 'offers', count(*) from public.offers
union all select 'click_events', count(*) from public.click_events
union all select 'saved_listings', count(*) from public.saved_listings
union all select 'price_alerts', count(*) from public.price_alerts
union all select 'coupon_redemptions', count(*) from public.coupon_redemptions;

-- 2. Verify Row Level Security (RLS) is enabled on all 15 tables
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- 3. Sample cheapest-price comparison query (preview for Phase 3)
select
  l.title,
  c.name as category,
  p.name as provider,
  lpp.total_price,
  lpp.deposit,
  lpp.free_cancellation,
  lpp.fetched_at
from public.latest_provider_prices lpp
join public.listings l on l.id = lpp.listing_id
join public.categories c on c.id = l.category_id
join public.providers p on p.id = lpp.provider_id
order by l.title, lpp.total_price asc
limit 10;
