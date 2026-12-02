/**
 * Shared TypeScript interfaces mirroring the Phase 2 Supabase PostgreSQL schema.
 * Keeps Server Components, Route Handlers, and Client Components strictly typed.
 */

export interface City {
  id: string;
  name: string;
  slug: string;
  state: string;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  unit_label: string;
  sort_order: number;
  created_at: string;
}

export interface Provider {
  id: string;
  name: string;
  slug: string;
  adapter_key: string;
  website_url: string;
  logo_url: string | null;
  affiliate_param: string;
  commission_rate_pct: number;
  is_active: boolean;
  created_at: string;
}

export interface Listing {
  id: string;
  city_id: string;
  category_id: string;
  title: string;
  slug: string;
  area: string;
  description: string;
  photos: string[];
  amenities: string[];
  max_guests: number;
  rating_avg: number;
  review_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProviderListing {
  id: string;
  listing_id: string;
  provider_id: string;
  external_id: string;
  affiliate_url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type AvailabilityStatus = "available" | "limited" | "sold_out";

export interface PriceSnapshot {
  id: string;
  provider_listing_id: string;
  base_price: number;
  taxes_and_fees: number;
  total_price: number;
  currency: string;
  deposit: number;
  cancellation_policy: string;
  free_cancellation: boolean;
  availability_status: AvailabilityStatus;
  fetched_at: string;
}

export interface LatestProviderPrice {
  snapshot_id: string;
  provider_listing_id: string;
  listing_id: string;
  provider_id: string;
  external_id: string;
  affiliate_url: string;
  base_price: number;
  taxes_and_fees: number;
  total_price: number;
  currency: string;
  deposit: number;
  cancellation_policy: string;
  free_cancellation: boolean;
  availability_status: AvailabilityStatus;
  fetched_at: string;
}

export interface ClickEvent {
  id: string;
  sub_id: string;
  provider_listing_id: string;
  listing_id: string;
  provider_id: string;
  user_id: string | null;
  referrer: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface RentalPolicy {
  id: string;
  listing_id: string;
  deposit_amount: number;
  deposit_notes: string;
  damage_policy: string;
  fuel_policy: string;
  km_limit: string;
  id_requirements: string;
  check_in_out_notes: string;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  listing_id: string;
  user_id: string | null;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface SavedListing {
  id: string;
  user_id: string;
  listing_id: string;
  created_at: string;
}

export interface PriceAlert {
  id: string;
  user_id: string;
  listing_id: string;
  target_price: number;
  is_active: boolean;
  last_triggered_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PlaceType = "food" | "cafe" | "attraction" | "viewpoint";

export interface Place {
  id: string;
  city_id: string;
  name: string;
  slug: string;
  place_type: PlaceType;
  area: string;
  description: string;
  photo_path: string | null;
  map_url: string;
  price_range: string;
  is_featured: boolean;
  created_at: string;
}

export interface Shop {
  id: string;
  city_id: string;
  place_id: string | null;
  name: string;
  slug: string;
  shop_type: string;
  area: string;
  address: string;
  map_url: string;
  photo_path: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Offer {
  id: string;
  shop_id: string;
  title: string;
  description: string;
  discount_label: string;
  code_prefix: string;
  terms: string;
  valid_until: string;
  max_redemptions: number;
  is_active: boolean;
  created_at: string;
}

export type CouponStatus = "claimed" | "redeemed" | "expired";

export interface CouponRedemption {
  id: string;
  offer_id: string;
  shop_id: string;
  user_id: string;
  coupon_code: string;
  status: CouponStatus;
  claimed_at: string;
  redeemed_at: string | null;
}
