import type {
  AdapterPriceQuote,
  ProviderAdapter,
  ProviderListingInput,
} from "@/lib/providers/types";

/**
 * Manual Data Provider Adapter (`adapter_key = "manual"`).
 *
 * Uses the latest manually verified snapshot stored in `price_snapshots`
 * (or entered via the Admin console in Phase 9) and emits a freshly verified
 * snapshot timestamp without inventing or scraping prices.
 */
export const manualAdapter: ProviderAdapter = {
  key: "manual",
  name: "Manual Partner Sheet",
  description:
    "Refreshes verification timestamps from manually entered partner rates in Supabase.",

  isConfigured(): boolean {
    return true;
  },

  async getPrices(
    listings: ProviderListingInput[]
  ): Promise<AdapterPriceQuote[]> {
    const nowIso = new Date().toISOString();
    const quotes: AdapterPriceQuote[] = [];

    for (const item of listings) {
      if (!item.latestSnapshot) continue;

      const base = Number(item.latestSnapshot.basePrice);
      const taxes = Number(item.latestSnapshot.taxesAndFees);
      const total = Number(item.latestSnapshot.totalPrice);

      quotes.push({
        providerListingId: item.providerListingId,
        basePrice: base,
        taxesAndFees: taxes,
        totalPrice: total > 0 ? total : base + taxes,
        currency: item.latestSnapshot.currency || "INR",
        deposit: Number(item.latestSnapshot.deposit),
        cancellationPolicy: item.latestSnapshot.cancellationPolicy,
        freeCancellation: item.latestSnapshot.freeCancellation,
        availabilityStatus: item.latestSnapshot.availabilityStatus,
        fetchedAt: nowIso,
      });
    }

    return quotes;
  },
};
