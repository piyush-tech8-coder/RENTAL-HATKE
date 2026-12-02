import type {
  AdapterPriceQuote,
  ProviderAdapter,
  ProviderListingInput,
} from "@/lib/providers/types";
import type { AvailabilityStatus } from "@/types/database";

/**
 * Generic HTTP price-feed adapter for OFFICIAL partner APIs / affiliate feeds.
 *
 * Works with any partner (hotel OTA affiliate API, bike-rental partner feed, your own
 * Google Sheet / Apps Script endpoint, etc.) that can return JSON in this shape:
 *
 *   POST <URL>   Authorization: Bearer <TOKEN>
 *   body:  { "ids": ["ext-1","ext-2"], "currency": "INR" }
 *   reply: { "prices": [ { "id": "ext-1", "base_price": 3200, "taxes_and_fees": 384,
 *                          "total_price": 3584, "deposit": 0, "currency": "INR",
 *                          "free_cancellation": true,
 *                          "cancellation_policy": "Free until 24h before",
 *                          "availability": "available" } ] }
 *
 * `id` must equal the `external_id` stored in `provider_listings`.
 * `total_price` is optional (computed as base + taxes if missing).
 * Responses that wrap the array as `data`, `results` or a bare array are also accepted.
 *
 * If a partner's real API has a different shape, only `mapRow()` below needs changing.
 */

interface HttpFeedConfig {
  key: string;
  name: string;
  description: string;
  envUrlKey: string;
  envTokenKey: string;
}

const BATCH_SIZE = 100;
const TIMEOUT_MS = 15_000;

type Row = Record<string, unknown>;

function num(v: unknown, fallback = 0): number {
  const n = typeof v === "string" ? Number(v.replace(/[, ₹]/g, "")) : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function pickRows(json: unknown): Row[] {
  if (Array.isArray(json)) return json as Row[];
  if (json && typeof json === "object") {
    const obj = json as Record<string, unknown>;
    for (const k of ["prices", "data", "results", "items"]) {
      if (Array.isArray(obj[k])) return obj[k] as Row[];
    }
  }
  return [];
}

function availability(v: unknown): AvailabilityStatus {
  const s = String(v ?? "available").toLowerCase();
  if (s === "sold_out" || s === "soldout" || s === "unavailable") return "sold_out";
  if (s === "limited" || s === "few_left") return "limited";
  return "available";
}

function mapRow(
  row: Row,
  byExternalId: Map<string, ProviderListingInput>,
  nowIso: string
): AdapterPriceQuote | null {
  const id = String(row.id ?? row.external_id ?? "");
  const input = byExternalId.get(id);
  if (!input) return null;

  const base = num(row.base_price ?? row.price ?? row.basePrice);
  const taxes = num(row.taxes_and_fees ?? row.taxes ?? row.taxesAndFees);
  const total = num(row.total_price ?? row.totalPrice, base + taxes);
  if (total <= 0) return null; // never store empty/invalid prices

  const prev = input.latestSnapshot;
  return {
    providerListingId: input.providerListingId,
    basePrice: base > 0 ? base : total - taxes,
    taxesAndFees: taxes,
    totalPrice: total,
    currency: String(row.currency ?? prev?.currency ?? "INR"),
    deposit: num(row.deposit, prev?.deposit ?? 0),
    cancellationPolicy: String(
      row.cancellation_policy ?? prev?.cancellationPolicy ?? "Standard cancellation"
    ),
    freeCancellation: Boolean(
      row.free_cancellation ?? row.freeCancellation ?? prev?.freeCancellation ?? false
    ),
    availabilityStatus: availability(row.availability ?? row.availability_status),
    fetchedAt: nowIso,
  };
}

export function createHttpFeedAdapter(config: HttpFeedConfig): ProviderAdapter {
  return {
    key: config.key,
    name: config.name,
    description: config.description,

    isConfigured(): boolean {
      return Boolean(process.env[config.envUrlKey] && process.env[config.envTokenKey]);
    },

    async getPrices(listings: ProviderListingInput[]): Promise<AdapterPriceQuote[]> {
      const url = process.env[config.envUrlKey];
      const token = process.env[config.envTokenKey];
      if (!url || !token || listings.length === 0) return [];

      const byExternalId = new Map(listings.map((l) => [l.externalId, l]));
      const ids = Array.from(byExternalId.keys());
      const nowIso = new Date().toISOString();
      const quotes: AdapterPriceQuote[] = [];

      for (let i = 0; i < ids.length; i += BATCH_SIZE) {
        const batch = ids.slice(i, i + BATCH_SIZE);
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ ids: batch, currency: "INR" }),
            cache: "no-store",
            signal: ctrl.signal,
          });
          if (!res.ok) {
            console.error(`[${config.key}] feed returned HTTP ${res.status}`);
            continue; // keep going; other batches / providers still refresh
          }
          for (const row of pickRows(await res.json())) {
            const q = mapRow(row, byExternalId, nowIso);
            if (q) quotes.push(q);
          }
        } catch (err) {
          console.error(`[${config.key}] feed request failed:`, err);
        } finally {
          clearTimeout(timer);
        }
      }

      return quotes;
    },
  };
}

/** Hotels / homestays / stays partner feed. */
export const hotelsFeedAdapter = createHttpFeedAdapter({
  key: "ota-official-api",
  name: "Hotels & Stays Partner Feed",
  description:
    "Official hotel/homestay affiliate API (set OTA_PARTNER_API_URL & OTA_PARTNER_API_KEY).",
  envUrlKey: "OTA_PARTNER_API_URL",
  envTokenKey: "OTA_PARTNER_API_KEY",
});

/** Bikes, scooters, camping gear partner feed. */
export const mobilityFeedAdapter = createHttpFeedAdapter({
  key: "mobility-official-api",
  name: "Bikes & Gear Partner Feed",
  description:
    "Official bike/scooter/camping inventory feed (set MOBILITY_API_URL & MOBILITY_API_KEY).",
  envUrlKey: "MOBILITY_API_URL",
  envTokenKey: "MOBILITY_API_KEY",
});

/** Any other affiliate JSON feed (e.g. your own Google Sheet / Apps Script endpoint). */
export const genericFeedAdapter = createHttpFeedAdapter({
  key: "affiliate-feed",
  name: "Generic Affiliate Feed",
  description: "Any JSON affiliate feed (set AFFILIATE_FEED_URL & AFFILIATE_FEED_TOKEN).",
  envUrlKey: "AFFILIATE_FEED_URL",
  envTokenKey: "AFFILIATE_FEED_TOKEN",
});
