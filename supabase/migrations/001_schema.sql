-- =============================================================================
-- Rental Hatke — Phase 2 Database Schema (PostgreSQL / Supabase)
-- =============================================================================
-- Core hierarchy:
--   cities + categories -> listings -> provider_listings -> price_snapshots
-- Supporting tables:
--   providers, click_events, rental_policies, reviews,
--   saved_listings, price_alerts, places, shops, offers, coupon_redemptions
-- =============================================================================

create extension if not exists "pgcrypto";

-- Shared trigger helper for updated_at columns
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. CITIES
-- -----------------------------------------------------------------------------
create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  state text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. CATEGORIES
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  unit_label text not null default 'day',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. PROVIDERS
-- -----------------------------------------------------------------------------
create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  adapter_key text not null default 'manual',
  website_url text not null,
  logo_url text,
  affiliate_param text not null default 'sub_id',
  commission_rate_pct numeric(5,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. LISTINGS
-- -----------------------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id) on delete restrict,
  category_id uuid not null references public.categories(id) on delete restrict,
  title text not null,
  slug text not null unique,
  area text not null,
  description text not null,
  photos text[] not null default '{}',
  amenities text[] not null default '{}',
  max_guests int not null default 2 check (max_guests > 0),
  rating_avg numeric(3,2) not null default 0 check (rating_avg >= 0 and rating_avg <= 5),
  review_count int not null default 0 check (review_count >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_listings_city_category
  on public.listings(city_id, category_id)
  where is_active = true;

create index if not exists idx_listings_rating
  on public.listings(rating_avg desc);

create trigger trg_listings_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. PROVIDER_LISTINGS (Join between a canonical listing and an external provider)
-- -----------------------------------------------------------------------------
create table if not exists public.provider_listings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  external_id text not null,
  affiliate_url text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (listing_id, provider_id)
);

create index if not exists idx_provider_listings_listing
  on public.provider_listings(listing_id)
  where is_active = true;

create index if not exists idx_provider_listings_provider
  on public.provider_listings(provider_id);

create trigger trg_provider_listings_updated_at
  before update on public.provider_listings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. PRICE_SNAPSHOTS (Time-series prices per provider_listing)
-- -----------------------------------------------------------------------------
create table if not exists public.price_snapshots (
  id uuid primary key default gen_random_uuid(),
  provider_listing_id uuid not null references public.provider_listings(id) on delete cascade,
  base_price numeric(10,2) not null check (base_price >= 0),
  taxes_and_fees numeric(10,2) not null default 0 check (taxes_and_fees >= 0),
  total_price numeric(10,2) not null check (total_price >= 0),
  currency text not null default 'INR',
  deposit numeric(10,2) not null default 0 check (deposit >= 0),
  cancellation_policy text not null default 'Standard cancellation',
  free_cancellation boolean not null default false,
  availability_status text not null default 'available'
    check (availability_status in ('available', 'limited', 'sold_out')),
  fetched_at timestamptz not null default now()
);

create index if not exists idx_price_snapshots_latest
  on public.price_snapshots(provider_listing_id, fetched_at desc);

create index if not exists idx_price_snapshots_total_price
  on public.price_snapshots(total_price);

-- Convenience view returning the most recent snapshot per active provider_listing
create or replace view public.latest_provider_prices
with (security_invoker = true) as
select distinct on (ps.provider_listing_id)
  ps.id as snapshot_id,
  ps.provider_listing_id,
  pl.listing_id,
  pl.provider_id,
  pl.external_id,
  pl.affiliate_url,
  ps.base_price,
  ps.taxes_and_fees,
  ps.total_price,
  ps.currency,
  ps.deposit,
  ps.cancellation_policy,
  ps.free_cancellation,
  ps.availability_status,
  ps.fetched_at
from public.price_snapshots ps
join public.provider_listings pl on pl.id = ps.provider_listing_id
where pl.is_active = true
order by ps.provider_listing_id, ps.fetched_at desc;

-- -----------------------------------------------------------------------------
-- 7. CLICK_EVENTS (Affiliate outbound tracking via /api/go)
-- -----------------------------------------------------------------------------
create table if not exists public.click_events (
  id uuid primary key default gen_random_uuid(),
  sub_id text not null unique,
  provider_listing_id uuid not null references public.provider_listings(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  referrer text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_click_events_listing_created
  on public.click_events(listing_id, created_at desc);

create index if not exists idx_click_events_user
  on public.click_events(user_id)
  where user_id is not null;

-- -----------------------------------------------------------------------------
-- 8. RENTAL_POLICIES (Structured terms per listing)
-- -----------------------------------------------------------------------------
create table if not exists public.rental_policies (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null unique references public.listings(id) on delete cascade,
  deposit_amount numeric(10,2) not null default 0 check (deposit_amount >= 0),
  deposit_notes text not null default '',
  damage_policy text not null default '',
  fuel_policy text not null default 'Not applicable',
  km_limit text not null default 'Unlimited',
  id_requirements text not null default 'Government photo ID required',
  check_in_out_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_rental_policies_updated_at
  before update on public.rental_policies
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. REVIEWS
-- -----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  rating int not null check (rating between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_listing_created
  on public.reviews(listing_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 10. SAVED_LISTINGS (User bookmarks)
-- -----------------------------------------------------------------------------
create table if not exists public.saved_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

create index if not exists idx_saved_listings_user
  on public.saved_listings(user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 11. PRICE_ALERTS (User target price notifications)
-- -----------------------------------------------------------------------------
create table if not exists public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  target_price numeric(10,2) not null check (target_price > 0),
  is_active boolean not null default true,
  last_triggered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

create index if not exists idx_price_alerts_user
  on public.price_alerts(user_id, is_active);

create trigger trg_price_alerts_updated_at
  before update on public.price_alerts
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 12. PLACES (Local guide: food, cafes, attractions, viewpoints)
-- -----------------------------------------------------------------------------
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id) on delete cascade,
  name text not null,
  slug text not null unique,
  place_type text not null check (place_type in ('food', 'cafe', 'attraction', 'viewpoint')),
  area text not null,
  description text not null,
  photo_path text,
  map_url text not null,
  price_range text not null default '₹₹',
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_places_city_type
  on public.places(city_id, place_type);

-- -----------------------------------------------------------------------------
-- 13. SHOPS (Local partner shops offering student discounts)
-- -----------------------------------------------------------------------------
create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id) on delete cascade,
  place_id uuid references public.places(id) on delete set null,
  name text not null,
  slug text not null unique,
  shop_type text not null,
  area text not null,
  address text not null,
  map_url text not null,
  photo_path text,
  -- SHA-256 hex digest of shop verification PIN; checked server-side in /discounts/verify
  owner_pin_hash text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_shops_city_active
  on public.shops(city_id)
  where is_active = true;

-- -----------------------------------------------------------------------------
-- 14. OFFERS (Student discount offers per shop)
-- -----------------------------------------------------------------------------
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  title text not null,
  description text not null,
  discount_label text not null,
  code_prefix text not null,
  terms text not null default 'Valid with college student ID.',
  valid_until timestamptz not null,
  max_redemptions int not null default 500 check (max_redemptions > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_offers_shop_active
  on public.offers(shop_id)
  where is_active = true;

-- -----------------------------------------------------------------------------
-- 15. COUPON_REDEMPTIONS (Claimed & redeemed student coupons)
-- -----------------------------------------------------------------------------
create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  coupon_code text not null unique,
  status text not null default 'claimed'
    check (status in ('claimed', 'redeemed', 'expired')),
  claimed_at timestamptz not null default now(),
  redeemed_at timestamptz,
  unique (offer_id, user_id)
);

create index if not exists idx_coupon_redemptions_user
  on public.coupon_redemptions(user_id, claimed_at desc);

create index if not exists idx_coupon_redemptions_code
  on public.coupon_redemptions(coupon_code);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================

alter table public.cities enable row level security;
alter table public.categories enable row level security;
alter table public.providers enable row level security;
alter table public.listings enable row level security;
alter table public.provider_listings enable row level security;
alter table public.price_snapshots enable row level security;
alter table public.click_events enable row level security;
alter table public.rental_policies enable row level security;
alter table public.reviews enable row level security;
alter table public.saved_listings enable row level security;
alter table public.price_alerts enable row level security;
alter table public.places enable row level security;
alter table public.shops enable row level security;
alter table public.offers enable row level security;
alter table public.coupon_redemptions enable row level security;

-- Public read-only catalog & guide tables
create policy "Public read cities"
  on public.cities for select using (is_active = true);

create policy "Public read categories"
  on public.categories for select using (true);

create policy "Public read providers"
  on public.providers for select using (is_active = true);

create policy "Public read listings"
  on public.listings for select using (is_active = true);

create policy "Public read provider_listings"
  on public.provider_listings for select using (is_active = true);

create policy "Public read price_snapshots"
  on public.price_snapshots for select using (true);

create policy "Public read rental_policies"
  on public.rental_policies for select using (true);

create policy "Public read reviews"
  on public.reviews for select using (true);

create policy "Authenticated users insert own reviews"
  on public.reviews for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Public read places"
  on public.places for select using (true);

create policy "Public read shops"
  on public.shops for select using (is_active = true);

create policy "Public read offers"
  on public.offers for select using (is_active = true);

-- Click events: server-side service role inserts; users may view only their own clicks
create policy "Users read own click_events"
  on public.click_events for select
  to authenticated
  using (auth.uid() = user_id);

-- Saved listings: strict owner-only access
create policy "Users select own saved_listings"
  on public.saved_listings for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users insert own saved_listings"
  on public.saved_listings for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users delete own saved_listings"
  on public.saved_listings for delete
  to authenticated
  using (auth.uid() = user_id);

-- Price alerts: strict owner-only access
create policy "Users select own price_alerts"
  on public.price_alerts for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users insert own price_alerts"
  on public.price_alerts for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users update own price_alerts"
  on public.price_alerts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete own price_alerts"
  on public.price_alerts for delete
  to authenticated
  using (auth.uid() = user_id);

-- Coupon redemptions: students read & claim their own coupons;
-- shop redemptions are verified and updated server-side via Service Role.
create policy "Users select own coupon_redemptions"
  on public.coupon_redemptions for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users insert own coupon_redemptions"
  on public.coupon_redemptions for insert
  to authenticated
  with check (auth.uid() = user_id and status = 'claimed');
