import { FALLBACK_LISTINGS } from "@/lib/data/pune-fallback";
import {
  genericFeedAdapter,
  hotelsFeedAdapter,
  mobilityFeedAdapter,
} from "@/lib/providers/adapters/http-feed";
import { manualAdapter } from "@/lib/providers/adapters/manual";
import type {
  AdapterPriceQuote,
  ProviderAdapter,
  ProviderListingInput,
} from "@/lib/providers/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import type { AvailabilityStatus } from "@/types/database";

const ADAPTER_MAP = new Map<string, ProviderAdapter>([
  [manualAdapter.key, manualAdapter],
  [genericFeedAdapter.key, genericFeedAdapter],
  [hotelsFeedAdapter.key, hotelsFeedAdapter],
  [mobilityFeedAdapter.key, mobilityFeedAdapter],
]);

export function listProviderAdapters(): ProviderAdapter[] {
  return Array.from(ADAPTER_MAP.values());
}

export function getProviderAdapter(adapterKey: string): ProviderAdapter {
  return ADAPTER_MAP.get(adapterKey) ?? manualAdapter;
}

export interface ProviderRefreshStat {
  providerSlug: string;
  providerName: string;
  adapterKey: string;
  adapterConfigured: boolean;
  listingsChecked: number;
  quotesGenerated: number;
}

export interface RefreshSummary {
  mode: "supabase" | "preview";
  dryRun: boolean;
  providersProcessed: number;
  snapshotsInserted: number;
  alertsTriggered: number;
  durationMs: number;
  refreshedAt: string;
  results: ProviderRefreshStat[];
}

/**
 * Runs a full (or single-provider) price refresh across configured ProviderAdapters.
 * Intended to be called every 6 hours by GitHub Actions (`/api/cron/refresh`) or manually.
 */
export async function runPriceRefresh(options?: {
  providerSlug?: string;
  dryRun?: boolean;
}): Promise<RefreshSummary> {
  const startMs = Date.now();
  const dryRun = Boolean(options?.dryRun);
  const filterSlug = options?.providerSlug?.trim() || undefined;

  if (!isSupabaseAdminConfigured()) {
    return runPreviewRefresh(startMs, dryRun, filterSlug);
  }

  const admin = createAdminClient();

  let providersQuery = admin
    .from("providers")
    .select("id, name, slug, adapter_key")
    .eq("is_active", true);

  if (filterSlug) {
    providersQuery = providersQuery.eq("slug", filterSlug);
  }

  const [providersRes, plRes, latestRes] = await Promise.all([
    providersQuery,
    admin
      .from("provider_listings")
      .select("id, listing_id, provider_id, external_id, affiliate_url")
      .eq("is_active", true),
    admin.from("latest_provider_prices").select("*"),
  ]);

  if (providersRes.error) {
    throw new Error(`Failed loading providers: ${providersRes.error.message}`);
  }
  if (plRes.error) {
    throw new Error(
      `Failed loading provider_listings: ${plRes.error.message}`
    );
  }

  const latestMap = new Map<
    string,
    NonNullable<ProviderListingInput["latestSnapshot"]>
  >();

  for (const row of latestRes.data ?? []) {
    latestMap.set(row.provider_listing_id as string, {
      basePrice: Number(row.base_price),
      taxesAndFees: Number(row.taxes_and_fees),
      totalPrice: Number(row.total_price),
      currency: (row.currency as string) || "INR",
      deposit: Number(row.deposit),
      cancellationPolicy: row.cancellation_policy as string,
      freeCancellation: Boolean(row.free_cancellation),
      availabilityStatus: row.availability_status as AvailabilityStatus,
      fetchedAt: row.fetched_at as string,
    });
  }

  const providers = providersRes.data ?? [];
  const results: ProviderRefreshStat[] = [];
  const allQuotesToInsert: Array<{
    quote: AdapterPriceQuote;
    listingId: string;
  }> = [];

  for (const prov of providers) {
    const adapter = getProviderAdapter(prov.adapter_key as string);
    const matchingListings = (plRes.data ?? []).filter(
      (pl) => pl.provider_id === prov.id
    );

    const inputs: ProviderListingInput[] = matchingListings.map((pl) => ({
      providerListingId: pl.id as string,
      listingId: pl.listing_id as string,
      providerId: prov.id as string,
      providerSlug: prov.slug as string,
      externalId: pl.external_id as string,
      affiliateUrl: pl.affiliate_url as string,
      latestSnapshot: latestMap.get(pl.id as string),
    }));

    const adapterConfigured = adapter.isConfigured();
    const quotes =
      adapterConfigured && inputs.length > 0
        ? await adapter.getPrices(inputs)
        : [];

    const listingByPl = new Map(inputs.map((i) => [i.providerListingId, i.listingId]));
    for (const q of quotes) {
      const lid = listingByPl.get(q.providerListingId);
      if (lid) {
        allQuotesToInsert.push({ quote: q, listingId: lid });
      }
    }

    results.push({
      providerSlug: prov.slug as string,
      providerName: prov.name as string,
      adapterKey: adapter.key,
      adapterConfigured,
      listingsChecked: inputs.length,
      quotesGenerated: quotes.length,
    });
  }

  let snapshotsInserted = 0;
  let alertsTriggered = 0;
  const nowIso = new Date().toISOString();

  if (!dryRun && allQuotesToInsert.length > 0) {
    const snapshotRows = allQuotesToInsert.map(({ quote }) => ({
      provider_listing_id: quote.providerListingId,
      base_price: quote.basePrice,
      taxes_and_fees: quote.taxesAndFees,
      total_price: quote.totalPrice,
      currency: quote.currency,
      deposit: quote.deposit,
      cancellation_policy: quote.cancellationPolicy,
      free_cancellation: quote.freeCancellation,
      availability_status: quote.availabilityStatus,
      fetched_at: quote.fetchedAt,
    }));

    const { error: insertErr } = await admin
      .from("price_snapshots")
      .insert(snapshotRows);

    if (insertErr) {
      throw new Error(`Failed inserting snapshots: ${insertErr.message}`);
    }

    snapshotsInserted = snapshotRows.length;

    // Evaluate active price alerts against newly refreshed quotes
    const minPriceByListing = new Map<string, number>();
    for (const { quote, listingId } of allQuotesToInsert) {
      if (quote.availabilityStatus === "sold_out") continue;
      const prev = minPriceByListing.get(listingId);
      if (prev === undefined || quote.totalPrice < prev) {
        minPriceByListing.set(listingId, quote.totalPrice);
      }
    }

    const listingIds = Array.from(minPriceByListing.keys());
    if (listingIds.length > 0) {
      const { data: activeAlerts } = await admin
        .from("price_alerts")
        .select("id, listing_id, target_price")
        .eq("is_active", true)
        .in("listing_id", listingIds);

      const triggeredAlertIds = (activeAlerts ?? [])
        .filter((a) => {
          const minPrice = minPriceByListing.get(a.listing_id as string);
          return (
            minPrice !== undefined && minPrice <= Number(a.target_price)
          );
        })
        .map((a) => a.id as string);

      if (triggeredAlertIds.length > 0) {
        await admin
          .from("price_alerts")
          .update({ last_triggered_at: nowIso })
          .in("id", triggeredAlertIds);
        alertsTriggered = triggeredAlertIds.length;
      }
    }
  }

  return {
    mode: "supabase",
    dryRun,
    providersProcessed: providers.length,
    snapshotsInserted,
    alertsTriggered,
    durationMs: Date.now() - startMs,
    refreshedAt: nowIso,
    results,
  };
}

async function runPreviewRefresh(
  startMs: number,
  dryRun: boolean,
  filterSlug?: string
): Promise<RefreshSummary> {
  const byProvider = new Map<string, { name: string; inputs: ProviderListingInput[] }>();
  const nowIso = new Date().toISOString();

  for (const listing of FALLBACK_LISTINGS) {
    for (const q of listing.quotes) {
      if (filterSlug && q.providerSlug !== filterSlug) continue;
      const bucket = byProvider.get(q.providerSlug) ?? {
        name: q.providerName,
        inputs: [],
      };
      bucket.inputs.push({
        providerListingId: q.providerListingId,
        listingId: listing.id,
        providerId: q.providerSlug,
        providerSlug: q.providerSlug,
        externalId: `${q.providerSlug}-${listing.slug}`,
        affiliateUrl: q.affiliateUrl,
        latestSnapshot: {
          basePrice: q.basePrice,
          taxesAndFees: q.taxesAndFees,
          totalPrice: q.totalPrice,
          currency: "INR",
          deposit: q.deposit,
          cancellationPolicy: q.cancellationPolicy,
          freeCancellation: q.freeCancellation,
          availabilityStatus: "available",
          fetchedAt: nowIso,
        },
      });
      byProvider.set(q.providerSlug, bucket);
    }
  }

  const results: ProviderRefreshStat[] = [];
  for (const [slug, group] of byProvider.entries()) {
    const quotes = await manualAdapter.getPrices(group.inputs);
    results.push({
      providerSlug: slug,
      providerName: group.name,
      adapterKey: manualAdapter.key,
      adapterConfigured: true,
      listingsChecked: group.inputs.length,
      quotesGenerated: quotes.length,
    });
  }

  return {
    mode: "preview",
    dryRun: true || dryRun,
    providersProcessed: results.length,
    snapshotsInserted: 0,
    alertsTriggered: 0,
    durationMs: Date.now() - startMs,
    refreshedAt: nowIso,
    results,
  };
}
