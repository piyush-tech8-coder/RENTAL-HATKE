import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Category, City } from "@/types/database";
import {
  FALLBACK_CATEGORIES,
  FALLBACK_CITIES,
  FALLBACK_LISTINGS,
} from "./pune-fallback";

export interface ProviderOfferQuote {
  providerListingId: string;
  providerName: string;
  providerSlug: string;
  affiliateUrl: string;
  basePrice: number;
  taxesAndFees: number;
  totalPrice: number;
  deposit: number;
  cancellationPolicy: string;
  freeCancellation: boolean;
  fetchedAt: string;
}

export interface ListingComparison {
  id: string;
  slug: string;
  title: string;
  area: string;
  description: string;
  photo: string;
  amenities: string[];
  maxGuests: number;
  ratingAvg: number;
  reviewCount: number;
  categoryName: string;
  categorySlug: string;
  unitLabel: string;
  cityName: string;
  citySlug: string;
  cheapestPrice: number;
  highestPrice: number;
  savingsAmount: number;
  latestFetchedAt: string;
  quotes: ProviderOfferQuote[];
}

export type SortOption = "cheapest" | "rating" | "updated" | "savings";

export interface SearchFilters {
  city?: string;
  category?: string;
  q?: string;
  guests?: number;
  checkIn?: string;
  checkOut?: string;
  maxPrice?: number;
  minRating?: number;
  depositFilter?: "any" | "zero" | "up_to_1000";
  freeCancellation?: boolean;
  sort?: SortOption;
}

export interface SearchResponse {
  items: ListingComparison[];
  cities: City[];
  categories: Category[];
  dataSource: "supabase" | "preview";
  generatedAtMs: number;
}

function buildFallbackComparisons(): ListingComparison[] {
  const now = Date.now();
  const catMap = new Map(FALLBACK_CATEGORIES.map((c) => [c.slug, c]));

  return FALLBACK_LISTINGS.map((item) => {
    const category = catMap.get(item.categorySlug) ?? FALLBACK_CATEGORIES[0];
    const quotes: ProviderOfferQuote[] = item.quotes
      .map((q) => ({
        providerListingId: q.providerListingId,
        providerName: q.providerName,
        providerSlug: q.providerSlug,
        affiliateUrl: q.affiliateUrl,
        basePrice: q.basePrice,
        taxesAndFees: q.taxesAndFees,
        totalPrice: q.totalPrice,
        deposit: q.deposit,
        cancellationPolicy: q.cancellationPolicy,
        freeCancellation: q.freeCancellation,
        fetchedAt: new Date(now - q.minutesAgo * 60_000).toISOString(),
      }))
      .sort((a, b) => a.totalPrice - b.totalPrice);

    return summarizeComparison({
      id: item.id,
      slug: item.slug,
      title: item.title,
      area: item.area,
      description: item.description,
      photo: item.photo,
      amenities: item.amenities,
      maxGuests: item.maxGuests,
      ratingAvg: item.ratingAvg,
      reviewCount: item.reviewCount,
      categoryName: category.name,
      categorySlug: category.slug,
      unitLabel: category.unit_label,
      cityName: FALLBACK_CITIES.find((c) => c.slug === (item.citySlug ?? "pune"))?.name ?? "Pune",
      citySlug: item.citySlug ?? "pune",
      quotes,
    });
  });
}

function summarizeComparison(
  base: Omit<
    ListingComparison,
    "cheapestPrice" | "highestPrice" | "savingsAmount" | "latestFetchedAt"
  >
): ListingComparison {
  const sorted = [...base.quotes].sort((a, b) => a.totalPrice - b.totalPrice);
  const cheapestPrice = sorted[0]?.totalPrice ?? 0;
  const highestPrice = sorted[sorted.length - 1]?.totalPrice ?? cheapestPrice;
  const latestFetchedAt =
    sorted.reduce((latest, q) =>
      new Date(q.fetchedAt).getTime() > new Date(latest).getTime()
        ? q.fetchedAt
        : latest
    , sorted[0]?.fetchedAt ?? new Date().toISOString());

  return {
    ...base,
    quotes: sorted,
    cheapestPrice,
    highestPrice,
    savingsAmount: Math.max(0, highestPrice - cheapestPrice),
    latestFetchedAt,
  };
}

function applyFiltersAndSort(
  items: ListingComparison[],
  filters: SearchFilters
): ListingComparison[] {
  const query = filters.q?.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (filters.city && filters.city !== "all" && item.citySlug !== filters.city) {
      return false;
    }
    if (
      filters.category &&
      filters.category !== "all" &&
      item.categorySlug !== filters.category
    ) {
      return false;
    }
    if (filters.guests && item.maxGuests < filters.guests) {
      return false;
    }
    if (query) {
      const haystack =
        `${item.title} ${item.area} ${item.description} ${item.categoryName}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (filters.minRating && item.ratingAvg < filters.minRating) {
      return false;
    }

    // Filter quotes inside each listing when price, deposit, or free-cancellation filters apply
    const matchingQuotes = item.quotes.filter((q) => {
      if (filters.maxPrice && q.totalPrice > filters.maxPrice) return false;
      if (filters.depositFilter === "zero" && q.deposit > 0) return false;
      if (filters.depositFilter === "up_to_1000" && q.deposit > 1000) return false;
      if (filters.freeCancellation && !q.freeCancellation) return false;
      return true;
    });

    return matchingQuotes.length > 0;
  });

  const sortBy = filters.sort ?? "cheapest";
  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "rating":
        return b.ratingAvg - a.ratingAvg || a.cheapestPrice - b.cheapestPrice;
      case "updated":
        return (
          new Date(b.latestFetchedAt).getTime() -
          new Date(a.latestFetchedAt).getTime()
        );
      case "savings":
        return b.savingsAmount - a.savingsAmount || a.cheapestPrice - b.cheapestPrice;
      case "cheapest":
      default:
        return a.cheapestPrice - b.cheapestPrice;
    }
  });
}

async function fetchFromSupabase(): Promise<{
  cities: City[];
  categories: Category[];
  items: ListingComparison[];
} | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();

    const [citiesRes, categoriesRes, listingsRes, pricesRes, providersRes] =
      await Promise.all([
        supabase.from("cities").select("*").eq("is_active", true).order("name"),
        supabase.from("categories").select("*").order("sort_order"),
        supabase.from("listings").select("*").eq("is_active", true),
        supabase
          .from("latest_provider_prices")
          .select("*")
          .neq("availability_status", "sold_out"),
        supabase.from("providers").select("id, name, slug").eq("is_active", true),
      ]);

    if (
      citiesRes.error ||
      categoriesRes.error ||
      listingsRes.error ||
      pricesRes.error ||
      providersRes.error ||
      !listingsRes.data ||
      listingsRes.data.length === 0
    ) {
      return null;
    }

    const cityMap = new Map((citiesRes.data as City[]).map((c) => [c.id, c]));
    const catMap = new Map(
      (categoriesRes.data as Category[]).map((c) => [c.id, c])
    );
    const providerMap = new Map(
      providersRes.data.map((p) => [p.id as string, p as { id: string; name: string; slug: string }])
    );

    const quotesByListing = new Map<string, ProviderOfferQuote[]>();
    for (const row of pricesRes.data) {
      const provider = providerMap.get(row.provider_id as string);
      if (!provider) continue;

      const list = quotesByListing.get(row.listing_id as string) ?? [];
      list.push({
        providerListingId: row.provider_listing_id as string,
        providerName: provider.name,
        providerSlug: provider.slug,
        affiliateUrl: row.affiliate_url as string,
        basePrice: Number(row.base_price),
        taxesAndFees: Number(row.taxes_and_fees),
        totalPrice: Number(row.total_price),
        deposit: Number(row.deposit),
        cancellationPolicy: row.cancellation_policy as string,
        freeCancellation: Boolean(row.free_cancellation),
        fetchedAt: row.fetched_at as string,
      });
      quotesByListing.set(row.listing_id as string, list);
    }

    const items: ListingComparison[] = [];
    for (const l of listingsRes.data) {
      const quotes = quotesByListing.get(l.id as string) ?? [];
      if (quotes.length === 0) continue;

      const city = cityMap.get(l.city_id as string);
      const cat = catMap.get(l.category_id as string);
      if (!city || !cat) continue;

      items.push(
        summarizeComparison({
          id: l.id as string,
          slug: l.slug as string,
          title: l.title as string,
          area: l.area as string,
          description: l.description as string,
          photo:
            Array.isArray(l.photos) && l.photos.length > 0
              ? (l.photos[0] as string)
              : `/images/placeholder-${cat.slug}.svg`,
          amenities: Array.isArray(l.amenities) ? (l.amenities as string[]) : [],
          maxGuests: Number(l.max_guests),
          ratingAvg: Number(l.rating_avg),
          reviewCount: Number(l.review_count),
          categoryName: cat.name,
          categorySlug: cat.slug,
          unitLabel: cat.unit_label,
          cityName: city.name,
          citySlug: city.slug,
          quotes,
        })
      );
    }

    return {
      cities: citiesRes.data as City[],
      categories: categoriesRes.data as Category[],
      items,
    };
  } catch {
    return null;
  }
}

export async function getCatalogMeta(): Promise<{
  cities: City[];
  categories: Category[];
  dataSource: "supabase" | "preview";
}> {
  if (!isSupabaseConfigured()) {
    return {
      cities: FALLBACK_CITIES,
      categories: FALLBACK_CATEGORIES,
      dataSource: "preview",
    };
  }

  try {
    const supabase = await createClient();
    const [citiesRes, categoriesRes] = await Promise.all([
      supabase.from("cities").select("*").eq("is_active", true).order("name"),
      supabase.from("categories").select("*").order("sort_order"),
    ]);

    if (
      citiesRes.error ||
      categoriesRes.error ||
      !citiesRes.data?.length ||
      !categoriesRes.data?.length
    ) {
      return {
        cities: FALLBACK_CITIES,
        categories: FALLBACK_CATEGORIES,
        dataSource: "preview",
      };
    }

    return {
      cities: citiesRes.data as City[],
      categories: categoriesRes.data as Category[],
      dataSource: "supabase",
    };
  } catch {
    return {
      cities: FALLBACK_CITIES,
      categories: FALLBACK_CATEGORIES,
      dataSource: "preview",
    };
  }
}

export async function searchComparisons(
  filters: SearchFilters
): Promise<SearchResponse> {
  const generatedAtMs = Date.now();
  const live = await fetchFromSupabase();

  if (live) {
    return {
      cities: live.cities,
      categories: live.categories,
      items: applyFiltersAndSort(live.items, filters),
      dataSource: "supabase",
      generatedAtMs,
    };
  }

  return {
    cities: FALLBACK_CITIES,
    categories: FALLBACK_CATEGORIES,
    items: applyFiltersAndSort(buildFallbackComparisons(), filters),
    dataSource: "preview",
    generatedAtMs,
  };
}
