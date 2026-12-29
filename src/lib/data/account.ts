// User-scoped data layer for Phase 7 Account Dashboard, Saved Listings & Price Alerts.
// Uses the authenticated user's Supabase client (`createClient`) so PostgreSQL RLS
// guarantees users can only read and modify their own rows.

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { CouponStatus } from "@/types/database";

export interface SavedListingItem {
  savedId: string;
  listingId: string;
  slug: string;
  title: string;
  area: string;
  categoryName: string;
  categorySlug: string;
  unitLabel: string;
  photo: string;
  ratingAvg: number;
  cheapestPrice: number | null;
  savedAt: string;
}

export interface PriceAlertItem {
  alertId: string;
  listingId: string;
  slug: string;
  title: string;
  area: string;
  unitLabel: string;
  targetPrice: number;
  currentCheapestPrice: number | null;
  isActive: boolean;
  isTriggered: boolean;
  lastTriggeredAt: string | null;
}

export interface AccountCouponItem {
  id: string;
  couponCode: string;
  status: CouponStatus;
  claimedAt: string;
  shopName: string;
  shopArea: string;
  offerTitle: string;
  discountLabel: string;
}

export interface AccountDashboardData {
  supabaseReady: boolean;
  user: { id: string; email: string | null; phone: string | null } | null;
  savedListings: SavedListingItem[];
  priceAlerts: PriceAlertItem[];
  coupons: AccountCouponItem[];
}

export interface ListingUserPreferences {
  isSignedIn: boolean;
  isSaved: boolean;
  alert: {
    id: string;
    targetPrice: number;
    isActive: boolean;
  } | null;
}

/**
 * Checks whether the current user has saved a given listing or set a price alert on it.
 */
export async function getListingUserPreferences(
  listingId: string
): Promise<ListingUserPreferences> {
  if (!isSupabaseConfigured()) {
    return { isSignedIn: false, isSaved: false, alert: null };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { isSignedIn: false, isSaved: false, alert: null };
    }

    const [savedRes, alertRes] = await Promise.all([
      supabase
        .from("saved_listings")
        .select("id")
        .eq("listing_id", listingId)
        .maybeSingle(),
      supabase
        .from("price_alerts")
        .select("id, target_price, is_active")
        .eq("listing_id", listingId)
        .maybeSingle(),
    ]);

    return {
      isSignedIn: true,
      isSaved: Boolean(savedRes.data),
      alert: alertRes.data
        ? {
            id: alertRes.data.id as string,
            targetPrice: Number(alertRes.data.target_price),
            isActive: Boolean(alertRes.data.is_active),
          }
        : null,
    };
  } catch {
    return { isSignedIn: false, isSaved: false, alert: null };
  }
}

/**
 * Fetches all saved listings, price alerts, and claimed coupons for the signed-in user.
 * Protected by Supabase Row Level Security (`auth.uid() = user_id`).
 */
export async function getAccountDashboardData(): Promise<AccountDashboardData> {
  const supabaseReady = isSupabaseConfigured();
  if (!supabaseReady) {
    return {
      supabaseReady: false,
      user: null,
      savedListings: [],
      priceAlerts: [],
      coupons: [],
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        supabaseReady: true,
        user: null,
        savedListings: [],
        priceAlerts: [],
        coupons: [],
      };
    }

    const [savedRes, alertsRes, couponsRes] = await Promise.all([
      supabase
        .from("saved_listings")
        .select(
          "id, listing_id, created_at, listings(id, slug, title, area, photos, rating_avg, categories(name, slug, unit_label))"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("price_alerts")
        .select(
          "id, listing_id, target_price, is_active, last_triggered_at, created_at, listings(id, slug, title, area, categories(unit_label))"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("coupon_redemptions")
        .select(
          "id, coupon_code, status, claimed_at, shops(name, area), offers(title, discount_label)"
        )
        .order("claimed_at", { ascending: false }),
    ]);

    const listingIds = new Set<string>();
    for (const row of savedRes.data ?? []) {
      listingIds.add(row.listing_id as string);
    }
    for (const row of alertsRes.data ?? []) {
      listingIds.add(row.listing_id as string);
    }

    const cheapestByListing = new Map<string, number>();
    if (listingIds.size > 0) {
      const { data: priceRows } = await supabase
        .from("latest_provider_prices")
        .select("listing_id, total_price")
        .in("listing_id", Array.from(listingIds))
        .neq("availability_status", "sold_out");

      for (const row of priceRows ?? []) {
        const lid = row.listing_id as string;
        const price = Number(row.total_price);
        const existing = cheapestByListing.get(lid);
        if (existing === undefined || price < existing) {
          cheapestByListing.set(lid, price);
        }
      }
    }

    const savedListings: SavedListingItem[] = (savedRes.data ?? [])
      .map((row) => {
        const l = Array.isArray(row.listings) ? row.listings[0] : row.listings;
        if (!l) return null;
        const listingObj = l as {
          id: string;
          slug: string;
          title: string;
          area: string;
          photos?: string[];
          rating_avg: number;
          categories?:
            | { name?: string; slug?: string; unit_label?: string }
            | { name?: string; slug?: string; unit_label?: string }[];
        };
        const catRel = Array.isArray(listingObj.categories)
          ? listingObj.categories[0]
          : listingObj.categories;
        const categorySlug = catRel?.slug ?? "hotels-homestays";

        return {
          savedId: row.id as string,
          listingId: listingObj.id,
          slug: listingObj.slug,
          title: listingObj.title,
          area: listingObj.area,
          categoryName: catRel?.name ?? "Rental",
          categorySlug,
          unitLabel: catRel?.unit_label ?? "day",
          photo:
            Array.isArray(listingObj.photos) && listingObj.photos.length > 0
              ? listingObj.photos[0]
              : `/images/placeholder-${categorySlug}.svg`,
          ratingAvg: Number(listingObj.rating_avg),
          cheapestPrice: cheapestByListing.get(listingObj.id) ?? null,
          savedAt: row.created_at as string,
        };
      })
      .filter((x): x is SavedListingItem => x !== null);

    const priceAlerts: PriceAlertItem[] = (alertsRes.data ?? [])
      .map((row) => {
        const l = Array.isArray(row.listings) ? row.listings[0] : row.listings;
        if (!l) return null;
        const listingObj = l as {
          id: string;
          slug: string;
          title: string;
          area: string;
          categories?:
            | { unit_label?: string }
            | { unit_label?: string }[];
        };
        const catRel = Array.isArray(listingObj.categories)
          ? listingObj.categories[0]
          : listingObj.categories;
        const targetPrice = Number(row.target_price);
        const currentCheapestPrice = cheapestByListing.get(listingObj.id) ?? null;

        return {
          alertId: row.id as string,
          listingId: listingObj.id,
          slug: listingObj.slug,
          title: listingObj.title,
          area: listingObj.area,
          unitLabel: catRel?.unit_label ?? "day",
          targetPrice,
          currentCheapestPrice,
          isActive: Boolean(row.is_active),
          isTriggered:
            currentCheapestPrice !== null && currentCheapestPrice <= targetPrice,
          lastTriggeredAt: (row.last_triggered_at as string | null) ?? null,
        };
      })
      .filter((x): x is PriceAlertItem => x !== null);

    const coupons: AccountCouponItem[] = (couponsRes.data ?? []).map((row) => {
      const shopRel = Array.isArray(row.shops) ? row.shops[0] : row.shops;
      const offerRel = Array.isArray(row.offers) ? row.offers[0] : row.offers;
      const shop = shopRel as { name?: string; area?: string } | null;
      const offer = offerRel as
        | { title?: string; discount_label?: string }
        | null;

      return {
        id: row.id as string,
        couponCode: row.coupon_code as string,
        status: row.status as CouponStatus,
        claimedAt: row.claimed_at as string,
        shopName: shop?.name ?? "Partner Shop",
        shopArea: shop?.area ?? "Pune",
        offerTitle: offer?.title ?? "Student Offer",
        discountLabel: offer?.discount_label ?? "Discount",
      };
    });

    return {
      supabaseReady: true,
      user: { id: user.id, email: user.email ?? null, phone: user.phone || null },
      savedListings,
      priceAlerts,
      coupons,
    };
  } catch {
    return {
      supabaseReady: true,
      user: null,
      savedListings: [],
      priceAlerts: [],
      coupons: [],
    };
  }
}
