// Data layer for the individual listing detail page (`/listings/[slug]`).

import {
  FALLBACK_CATEGORIES,
  FALLBACK_CITIES,
  FALLBACK_LISTINGS,
} from "@/lib/data/pune-fallback";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export interface ProviderQuote {
  providerListingId: string;
  providerId: string;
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
  /** Vendor WhatsApp number (digits with country code), when the vendor shared one. */
  whatsappNumber?: string;
}

export interface ListingRentalPolicy {
  depositAmount: number;
  depositNotes: string;
  damagePolicy: string;
  fuelPolicy: string;
  kmLimit: string;
  idRequirements: string;
  checkInOutNotes: string;
}

export interface ListingReview {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
  photos: string[];
}

export interface ListingDetail {
  id: string;
  slug: string;
  title: string;
  area: string;
  cityName: string;
  categoryName: string;
  categorySlug: string;
  unitLabel: string;
  description: string;
  photos: string[];
  amenities: string[];
  maxGuests: number;
  ratingAvg: number;
  reviewCount: number;
  providerQuotes: ProviderQuote[];
  policy: ListingRentalPolicy;
  reviews: ListingReview[];
  dataSource: "supabase" | "preview";
  generatedAtMs: number;
}

function buildFallbackPolicy(
  categorySlug: string,
  minDeposit: number
): ListingRentalPolicy {
  if (categorySlug === "bikes-scooters") {
    return {
      depositAmount: minDeposit,
      depositNotes:
        minDeposit === 0
          ? "No upfront security deposit required."
          : `Refundable ₹${minDeposit.toLocaleString("en-IN")} deposit via UPI/card at pickup.`,
      damagePolicy:
        "Minor scratches covered; mirror or body breakage billed at OEM parts rate.",
      fuelPolicy: "Return with the same fuel level as pickup.",
      kmLimit: "120–250 km/day included (varies by bike); extra km billed at actuals.",
      idRequirements: "Original Driving License + Aadhaar / DigiLocker ID.",
      checkInOutNotes: "Flexible pickup & drop between 8:00 AM and 9:00 PM IST.",
    };
  }

  if (categorySlug === "camping-gear") {
    return {
      depositAmount: minDeposit,
      depositNotes:
        minDeposit === 0
          ? "No upfront security deposit required."
          : `Refundable ₹${minDeposit.toLocaleString("en-IN")} gear deposit returned after inspection.`,
      damagePolicy:
        "Normal trail dust is included; torn fabric, broken poles, or burns billed at part cost.",
      fuelPolicy: "Not applicable (stoves exclude fuel canisters).",
      kmLimit: "Not applicable",
      idRequirements: "Valid Government ID or College Student ID.",
      checkInOutNotes: "Friday evening pickup to Monday morning drop-off available.",
    };
  }

  return {
    depositAmount: minDeposit,
    depositNotes:
      minDeposit === 0
        ? "No security deposit required for verified bookings."
        : `Refundable ₹${minDeposit.toLocaleString("en-IN")} deposit returned via UPI at checkout.`,
    damagePolicy: "Standard room inspection at checkout; no hidden linen fees.",
    fuelPolicy: "Not applicable",
    kmLimit: "Not applicable",
    idRequirements: "Aadhaar, Passport, or Driving License required at check-in.",
    checkInOutNotes: "Standard check-in 12:00 PM · check-out 11:00 AM IST.",
  };
}

/**
 * Fetches full listing details, provider price quotes, rental policies, and reviews by slug.
 * Falls back cleanly to preview data when Supabase env vars or SQL tables are not connected yet.
 */
export async function getListingDetail(
  slug: string
): Promise<ListingDetail | null> {
  // Opt in to request-time rendering before reading the clock (needed by Cache Components).
  await connection();
  const generatedAtMs = Date.now();

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();

      const { data: listing, error: listingErr } = await supabase
        .from("listings")
        .select("*, cities(name), categories(name, slug, unit_label)")
        .eq("slug", slug)
        .eq("is_active", true)
        .single();

      if (!listingErr && listing) {
        const [pricesRes, providersRes, policyRes, reviewsRes] =
          await Promise.all([
            supabase
              .from("latest_provider_prices")
              .select("*")
              .eq("listing_id", listing.id)
              .neq("availability_status", "sold_out"),
            supabase
              .from("providers")
              .select("id, name, slug")
              .eq("is_active", true),
            supabase
              .from("rental_policies")
              .select("*")
              .eq("listing_id", listing.id)
              .maybeSingle(),
            supabase
              .from("reviews")
              .select("id, author_name, rating, comment, created_at, photos")
              .eq("listing_id", listing.id)
              .eq("status", "approved")
              .order("created_at", { ascending: false })
              .limit(10),
          ]);

        // Older databases (before migration 005) have no photos/status columns: fall back gracefully.
        let reviewRows = (reviewsRes.data ?? null) as Array<Record<string, unknown>> | null;
        if (reviewsRes.error) {
          const legacy = await supabase
            .from("reviews")
            .select("id, author_name, rating, comment, created_at")
            .eq("listing_id", listing.id)
            .order("created_at", { ascending: false })
            .limit(10);
          reviewRows = (legacy.data ?? null) as Array<Record<string, unknown>> | null;
        }

        // Optional vendor WhatsApp numbers (column exists after migration 005).
        const waRes = await supabase.from("providers").select("id, whatsapp_number");
        const whatsappById = new Map<string, string>(
          (waRes.error ? [] : (waRes.data ?? []))
            .filter((p) => p.whatsapp_number)
            .map((p) => [p.id as string, p.whatsapp_number as string])
        );

        const providerMap = new Map(
          (providersRes.data ?? []).map((p) => [
            p.id as string,
            p as { id: string; name: string; slug: string },
          ])
        );

        const providerQuotes: ProviderQuote[] = (pricesRes.data ?? [])
          .map((row): ProviderQuote | null => {
            const prov = providerMap.get(row.provider_id as string);
            if (!prov) return null;
            return {
              providerListingId: row.provider_listing_id as string,
              providerId: prov.id,
              providerName: prov.name,
              providerSlug: prov.slug,
              affiliateUrl: row.affiliate_url as string,
              basePrice: Number(row.base_price),
              taxesAndFees: Number(row.taxes_and_fees),
              totalPrice: Number(row.total_price),
              deposit: Number(row.deposit),
              cancellationPolicy: row.cancellation_policy as string,
              freeCancellation: Boolean(row.free_cancellation),
              fetchedAt: row.fetched_at as string,
              whatsappNumber: whatsappById.get(prov.id),
            };
          })
          .filter((q): q is ProviderQuote => q !== null)
          .sort((a, b) => a.totalPrice - b.totalPrice);

        const cityRel = Array.isArray(listing.cities)
          ? listing.cities[0]
          : listing.cities;
        const catRel = Array.isArray(listing.categories)
          ? listing.categories[0]
          : listing.categories;

        const categorySlug = (catRel as { slug?: string } | null)?.slug ?? "hotels-homestays";
        const categoryName = (catRel as { name?: string } | null)?.name ?? "Rental";
        const unitLabel = (catRel as { unit_label?: string } | null)?.unit_label ?? "day";
        const cityName = (cityRel as { name?: string } | null)?.name ?? "Pune";

        const rawPhotos = Array.isArray(listing.photos)
          ? (listing.photos as string[]).filter(Boolean)
          : [];
        const photos =
          rawPhotos.length > 0
            ? rawPhotos
            : [`/images/placeholder-${categorySlug}.svg`];

        const policyRow = policyRes.data;
        const cheapestDeposit = providerQuotes[0]?.deposit ?? 0;
        const policy: ListingRentalPolicy = policyRow
          ? {
              depositAmount: Number(policyRow.deposit_amount),
              depositNotes: policyRow.deposit_notes as string,
              damagePolicy: policyRow.damage_policy as string,
              fuelPolicy: policyRow.fuel_policy as string,
              kmLimit: policyRow.km_limit as string,
              idRequirements: policyRow.id_requirements as string,
              checkInOutNotes: policyRow.check_in_out_notes as string,
            }
          : buildFallbackPolicy(categorySlug, cheapestDeposit);

        const reviews: ListingReview[] = (reviewRows ?? []).map((r) => ({
          id: r.id as string,
          authorName: r.author_name as string,
          rating: Number(r.rating),
          comment: r.comment as string,
          createdAt: r.created_at as string,
          photos: Array.isArray(r.photos) ? (r.photos as string[]) : [],
        }));

        return {
          id: listing.id as string,
          slug: listing.slug as string,
          title: listing.title as string,
          area: listing.area as string,
          cityName,
          categoryName,
          categorySlug,
          unitLabel,
          description: listing.description as string,
          photos,
          amenities: Array.isArray(listing.amenities)
            ? (listing.amenities as string[])
            : [],
          maxGuests: Number(listing.max_guests),
          ratingAvg: Number(listing.rating_avg),
          reviewCount: Number(listing.review_count),
          providerQuotes,
          policy,
          reviews,
          dataSource: "supabase",
          generatedAtMs,
        };
      }
    } catch {
      // Fall back to static preview data if tables/migrations aren't applied yet
    }
  }

  // Preview fallback dataset
  const fallback = FALLBACK_LISTINGS.find((l) => l.slug === slug);
  if (!fallback) return null;

  const category =
    FALLBACK_CATEGORIES.find((c) => c.slug === fallback.categorySlug) ??
    FALLBACK_CATEGORIES[0];

  const providerQuotes: ProviderQuote[] = fallback.quotes
    .map((q) => ({
      providerListingId: q.providerListingId,
      providerId: q.providerSlug,
      providerName: q.providerName,
      providerSlug: q.providerSlug,
      affiliateUrl: q.affiliateUrl,
      basePrice: q.basePrice,
      taxesAndFees: q.taxesAndFees,
      totalPrice: q.totalPrice,
      deposit: q.deposit,
      cancellationPolicy: q.cancellationPolicy,
      freeCancellation: q.freeCancellation,
      fetchedAt: new Date(generatedAtMs - q.minutesAgo * 60_000).toISOString(),
    }))
    .sort((a, b) => a.totalPrice - b.totalPrice);

  const minDeposit = providerQuotes[0]?.deposit ?? 0;

  return {
    id: fallback.id,
    slug: fallback.slug,
    title: fallback.title,
    area: fallback.area,
    cityName:
      FALLBACK_CITIES.find((c) => c.slug === (fallback.citySlug ?? "pune"))?.name ?? "Pune",
    categoryName: category.name,
    categorySlug: category.slug,
    unitLabel: category.unit_label,
    description: fallback.description,
    photos: [fallback.photo],
    amenities: fallback.amenities,
    maxGuests: fallback.maxGuests,
    ratingAvg: fallback.ratingAvg,
    reviewCount: fallback.reviewCount,
    providerQuotes,
    policy: buildFallbackPolicy(category.slug, minDeposit),
    reviews: [
      {
        id: `rev-${fallback.id}`,
        authorName: "Aarav K.",
        rating: 5,
        comment: `Transparent pricing and smooth pickup in ${fallback.area}. Total price matched exactly at checkout.`,
        createdAt: new Date(generatedAtMs - 3 * 86_400_000).toISOString(),
        photos: [],
      },
    ],
    dataSource: "preview",
    generatedAtMs,
  };
}
