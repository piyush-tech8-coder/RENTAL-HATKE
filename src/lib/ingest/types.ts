export type CategorySlug = "hotels-homestays" | "bikes-scooters" | "camping-gear";

/** One price quote for a listing from one source. */
export interface RawPrice {
  base: number;
  taxes?: number;
  deposit?: number;
  currency?: string;
  freeCancellation?: boolean;
  cancellationPolicy?: string;
}

/** A listing as reported by an ingestion source, before it is matched to the database. */
export interface RawListing {
  /** Provider slug, e.g. "google-places", "airbnb-affiliate", "my-partner". */
  source: string;
  /** The source's own id for the listing. */
  externalId: string;
  title: string;
  area?: string;
  categorySlug: CategorySlug;
  description?: string;
  /** Link the user is sent to (booking page, affiliate link or Google Maps page). */
  url: string;
  latitude?: number;
  longitude?: number;
  ratingAvg?: number;
  reviewCount?: number;
  /** Absent for sources that give no prices (Google Places). */
  price?: RawPrice;
}

export interface IngestSummary {
  citySlug: string;
  dryRun: boolean;
  rowsSeen: number;
  listingsCreated: number;
  listingsMatched: number;
  pricesWritten: number;
  skipped: { index: number; reason: string }[];
}
