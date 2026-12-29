// Server-side data layer for the Local Guide (places, Supabase Storage images, and discount shops).
// Falls back cleanly to static Pune preview data when Supabase is not configured yet.

import { FALLBACK_PLACES, FALLBACK_SHOPS } from "@/lib/data/guide-fallback";
import { KOLHAPUR_PLACES } from "@/lib/data/kolhapur-places";
import { resolveCity } from "@/lib/cities";
import { getGuideMediaUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Offer, Place, Shop } from "@/types/database";

export interface GuidePlace extends Place {
  city_name: string;
  image_url: string | null;
}

export interface ShopWithOffers extends Shop {
  city_name: string;
  image_url: string | null;
  offers: Offer[];
}

function hydratePlace(row: Place, cityName = "Pune"): GuidePlace {
  return {
    ...row,
    city_name: cityName,
    image_url: getGuideMediaUrl(row.photo_path),
  };
}

function hydrateShop(
  row: Shop & { offers?: Offer[] },
  cityName = "Pune"
): ShopWithOffers {
  return {
    ...row,
    city_name: cityName,
    image_url: getGuideMediaUrl(row.photo_path),
    offers: Array.isArray(row.offers) ? row.offers : [],
  };
}

/**
 * Fetches all local guide places for a city slug, ordered featured-first.
 */
export async function getPlaces(
  citySlug = "kolhapur"
): Promise<{ places: GuidePlace[]; dataSource: "supabase" | "preview" }> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: city } = await supabase
        .from("cities")
        .select("id, name")
        .eq("slug", citySlug)
        .maybeSingle();

      if (city) {
        const { data, error } = await supabase
          .from("places")
          .select("*")
          .eq("city_id", city.id)
          .order("is_featured", { ascending: false })
          .order("name", { ascending: true });

        if (!error && data && data.length > 0) {
          return {
            places: (data as Place[]).map((p) =>
              hydratePlace(p, city.name as string)
            ),
            dataSource: "supabase",
          };
        }
      }
    } catch {
      // Fall back to static preview dataset
    }
  }

  return {
    places: [...KOLHAPUR_PLACES, ...FALLBACK_PLACES]
      .filter((p) => p.city_id === `city-${citySlug}`)
      .map((p) => hydratePlace(p, resolveCity(citySlug).name)),
    dataSource: "preview",
  };
}

/**
 * Fetches a single place by slug along with nearby partner shops offering student discounts.
 */
export async function getPlaceDetail(slug: string): Promise<{
  place: GuidePlace;
  nearbyShops: ShopWithOffers[];
  dataSource: "supabase" | "preview";
} | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("places")
        .select("*, cities(name)")
        .eq("slug", slug)
        .maybeSingle();

      if (!error && data) {
        const cityRel = Array.isArray(data.cities)
          ? data.cities[0]
          : data.cities;
        const cityName = (cityRel as { name?: string } | null)?.name ?? "Pune";

        const { data: shopRows } = await supabase
          .from("shops")
          .select("*, offers(*)")
          .eq("city_id", data.city_id)
          .eq("is_active", true)
          .order("name", { ascending: true });

        const allShops = ((shopRows ?? []) as (Shop & { offers?: Offer[] })[]).map(
          (s) => hydrateShop(s, cityName)
        );
        const linked = allShops.filter((s) => s.place_id === data.id);
        const nearbyShops = linked.length > 0 ? linked : allShops.slice(0, 2);

        return {
          place: hydratePlace(data as Place, cityName),
          nearbyShops,
          dataSource: "supabase",
        };
      }
    } catch {
      // Fall back to static preview dataset
    }
  }

  const fallback = [...KOLHAPUR_PLACES, ...FALLBACK_PLACES].find((p) => p.slug === slug);
  if (!fallback) return null;

  const allShops = FALLBACK_SHOPS.map((s) => hydrateShop(s, "Pune"));
  const linked = allShops.filter((s) => s.place_id === fallback.id);
  const nearbyShops = linked.length > 0 ? linked : allShops.slice(0, 2);

  return {
    place: hydratePlace(fallback, resolveCity(fallback.city_id.replace("city-", "")).name),
    nearbyShops,
    dataSource: "preview",
  };
}

/**
 * Fetches all active shops offering student discounts in the given city.
 */
export async function getShopsWithOffers(
  citySlug = "kolhapur"
): Promise<{ shops: ShopWithOffers[]; dataSource: "supabase" | "preview" }> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: city } = await supabase
        .from("cities")
        .select("id, name")
        .eq("slug", citySlug)
        .maybeSingle();

      if (city) {
        const { data, error } = await supabase
          .from("shops")
          .select("*, offers(*)")
          .eq("city_id", city.id)
          .eq("is_active", true)
          .order("name", { ascending: true });

        if (!error && data && data.length > 0) {
          return {
            shops: (data as (Shop & { offers?: Offer[] })[]).map((s) =>
              hydrateShop(s, city.name as string)
            ),
            dataSource: "supabase",
          };
        }
      }
    } catch {
      // Fall back to static preview dataset
    }
  }

  return {
    shops: FALLBACK_SHOPS.filter((s) => s.city_id === `city-${citySlug}`).map((s) =>
      hydrateShop(s, resolveCity(citySlug).name)
    ),
    dataSource: "preview",
  };
}
