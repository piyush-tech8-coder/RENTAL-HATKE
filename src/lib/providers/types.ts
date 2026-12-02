import type { AvailabilityStatus } from "@/types/database";

/**
 * Input passed to a ProviderAdapter describing one active `provider_listings` row
 * and its latest stored snapshot (if available).
 */
export interface ProviderListingInput {
  providerListingId: string;
  listingId: string;
  providerId: string;
  providerSlug: string;
  externalId: string;
  affiliateUrl: string;
  latestSnapshot?: {
    basePrice: number;
    taxesAndFees: number;
    totalPrice: number;
    currency: string;
    deposit: number;
    cancellationPolicy: string;
    freeCancellation: boolean;
    availabilityStatus: AvailabilityStatus;
    fetchedAt: string;
  };
}

/**
 * Normalized price quote returned by any ProviderAdapter `getPrices()` implementation.
 * Every adapter must include taxes & fees in `totalPrice`.
 */
export interface AdapterPriceQuote {
  providerListingId: string;
  basePrice: number;
  taxesAndFees: number;
  totalPrice: number;
  currency: string;
  deposit: number;
  cancellationPolicy: string;
  freeCancellation: boolean;
  availabilityStatus: AvailabilityStatus;
  fetchedAt: string;
}

/**
 * Clean contract for all Rental Hatke price sources.
 * Compliance rule: implementations must ONLY read manually entered data,
 * official partner APIs, or authorized affiliate feeds — never scrape sites.
 */
export interface ProviderAdapter {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  isConfigured(): boolean;
  getPrices(listings: ProviderListingInput[]): Promise<AdapterPriceQuote[]>;
}
