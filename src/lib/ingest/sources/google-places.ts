import type { RawListing } from "@/lib/ingest/types";

const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.rating",
  "places.userRatingCount",
  "places.location",
  "places.googleMapsUri",
  "places.businessStatus",
].join(",");

/** Kolhapur city centre; searches are biased to a 20 km circle around it. */
const KOLHAPUR = { latitude: 16.705, longitude: 74.2433, radius: 20000 };

const QUERIES: { q: string; category: RawListing["categorySlug"] }[] = [
  { q: "bike rental in Kolhapur", category: "bikes-scooters" },
  { q: "scooter rental in Kolhapur", category: "bikes-scooters" },
  { q: "hotels in Kolhapur", category: "hotels-homestays" },
  { q: "homestay in Kolhapur", category: "hotels-homestays" },
  { q: "camping gear rental Kolhapur", category: "camping-gear" },
];

interface PlacesResponse {
  places?: {
    id: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    rating?: number;
    userRatingCount?: number;
    location?: { latitude: number; longitude: number };
    googleMapsUri?: string;
    businessStatus?: string;
  }[];
}

export function isGooglePlacesConfigured(): boolean {
  return Boolean(process.env.GOOGLE_MAPS_API_KEY);
}

function areaFromAddress(address: string): string {
  const parts = address.split(",").map((p) => p.trim()).filter(Boolean);
  // "Plot 4, Rajarampuri, Kolhapur, Maharashtra 416008, India" -> "Rajarampuri"
  return parts.length >= 4 ? parts[parts.length - 4] : "Kolhapur";
}

/**
 * Discovers businesses through the OFFICIAL Google Places API (New).
 * Google returns names, ratings and Maps links, but NOT rental prices, so these rows
 * carry no `price`. They become comparable once another source (CSV import, manual
 * entry, partner feed) adds prices for the same listing; the matcher links them.
 */
export async function fetchGooglePlaces(): Promise<RawListing[]> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) throw new Error("GOOGLE_MAPS_API_KEY is not set.");

  const out = new Map<string, RawListing>();

  for (const { q, category } of QUERIES) {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": FIELD_MASK,
      },
      body: JSON.stringify({
        textQuery: q,
        maxResultCount: 20,
        locationBias: {
          circle: {
            center: { latitude: KOLHAPUR.latitude, longitude: KOLHAPUR.longitude },
            radius: KOLHAPUR.radius,
          },
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`Google Places error ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    const data = (await res.json()) as PlacesResponse;

    for (const p of data.places ?? []) {
      if (!p.id || !p.displayName?.text) continue;
      if (p.businessStatus && p.businessStatus !== "OPERATIONAL") continue;
      if (out.has(p.id)) continue;
      out.set(p.id, {
        source: "google-places",
        externalId: p.id,
        title: p.displayName.text,
        area: areaFromAddress(p.formattedAddress ?? ""),
        categorySlug: category,
        description: p.formattedAddress ?? "",
        url: p.googleMapsUri ?? `https://www.google.com/maps/place/?q=place_id:${p.id}`,
        latitude: p.location?.latitude,
        longitude: p.location?.longitude,
        ratingAvg: p.rating,
        reviewCount: p.userRatingCount,
      });
    }
  }
  return [...out.values()];
}
