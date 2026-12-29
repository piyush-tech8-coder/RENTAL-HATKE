import { createAdminClient } from "@/lib/supabase/admin";
import { findMatch, type ExistingListing } from "@/lib/ingest/match";
import { providerNameFromSlug, slugify } from "@/lib/ingest/normalize";
import type { IngestSummary, RawListing } from "@/lib/ingest/types";

type Db = ReturnType<typeof createAdminClient>;

function must<T>(
  res: { data: T; error: { message: string } | null },
  what: string
): NonNullable<T> {
  if (res.error || res.data === null || res.data === undefined) {
    throw new Error(`${what}: ${res.error?.message ?? "no data"}`);
  }
  return res.data as NonNullable<T>;
}

/**
 * Writes ingested rows into Supabase:
 *  - matches each row to an existing listing in the city (or creates one),
 *  - Google Places rows only enrich the listing (place id, map link, location, rating),
 *    because Google gives no prices,
 *  - priced rows create a provider link + a new price snapshot, which the comparison
 *    pages pick up automatically.
 * With dryRun = true nothing is written.
 */
export async function runIngest(opts: {
  rows: RawListing[];
  citySlug: string;
  dryRun?: boolean;
}): Promise<IngestSummary> {
  const { rows, citySlug, dryRun = false } = opts;
  const summary: IngestSummary = {
    citySlug,
    dryRun,
    rowsSeen: rows.length,
    listingsCreated: 0,
    listingsMatched: 0,
    pricesWritten: 0,
    skipped: [],
  };

  const db: Db = createAdminClient();

  const city = must(
    await db.from("cities").select("id").eq("slug", citySlug).maybeSingle(),
    `City "${citySlug}" not found. Run the 004 migration first`
  );
  const cats = must(await db.from("categories").select("id, slug"), "categories");
  const catIdBySlug = new Map(cats.map((c) => [c.slug as string, c.id as string]));
  const catSlugById = new Map(cats.map((c) => [c.id as string, c.slug as string]));

  const listingRows = must(
    await db.from("listings").select("id, title, category_id, google_place_id").eq("city_id", city.id),
    "listings"
  );
  const existing: ExistingListing[] = listingRows.map((l) => ({
    id: l.id as string,
    title: l.title as string,
    categorySlug: catSlugById.get(l.category_id as string) ?? "",
  }));
  const byPlaceId = new Map(
    listingRows.filter((l) => l.google_place_id).map((l) => [l.google_place_id as string, l.id as string])
  );
  const providerIdBySlug = new Map<string, string>();

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    try {
      const categoryId = catIdBySlug.get(r.categorySlug);
      if (!categoryId) {
        summary.skipped.push({ index: i, reason: `Unknown category ${r.categorySlug}` });
        continue;
      }

      // 1) Find or create the listing
      let listingId: string | undefined =
        r.source === "google-places" ? byPlaceId.get(r.externalId) : undefined;
      if (!listingId) listingId = findMatch(r.title, r.categorySlug, existing)?.id;

      if (listingId) {
        summary.listingsMatched++;
      } else {
        summary.listingsCreated++;
        if (!dryRun) {
          const baseSlug = slugify(`${citySlug}-${r.title}`);
          const created = must(
            await db
              .from("listings")
              .upsert(
                {
                  city_id: city.id,
                  category_id: categoryId,
                  title: r.title,
                  slug: baseSlug,
                  area: r.area || "Kolhapur",
                  description: r.description || r.title,
                  max_guests: 2,
                  is_active: true,
                },
                { onConflict: "slug" }
              )
              .select("id")
              .single(),
            "create listing"
          );
          listingId = created.id as string;
          existing.push({ id: listingId, title: r.title, categorySlug: r.categorySlug });
        }
      }

      // 2) Enrich with Google data (place id, map link, coordinates, rating)
      if (r.source === "google-places" && listingId && !dryRun) {
        must(
          await db
            .from("listings")
            .update({
              google_place_id: r.externalId,
              google_maps_url: r.url,
              latitude: r.latitude ?? null,
              longitude: r.longitude ?? null,
              ...(r.ratingAvg ? { rating_avg: r.ratingAvg } : {}),
              ...(r.reviewCount ? { review_count: r.reviewCount } : {}),
              updated_at: new Date().toISOString(),
            })
            .eq("id", listingId)
            .select("id")
            .single(),
          "enrich listing"
        );
        byPlaceId.set(r.externalId, listingId);
      }

      // 3) Priced rows: provider link + snapshot
      if (r.price && listingId && !dryRun) {
        let providerId = providerIdBySlug.get(r.source);
        if (!providerId) {
          const p = must(
            await db
              .from("providers")
              .upsert(
                {
                  name: providerNameFromSlug(r.source),
                  slug: r.source,
                  adapter_key: "manual",
                  website_url: new URL(r.url).origin,
                  is_active: true,
                },
                { onConflict: "slug" }
              )
              .select("id")
              .single(),
            "provider"
          );
          providerId = p.id as string;
          providerIdBySlug.set(r.source, providerId);
        }

        const pl = must(
          await db
            .from("provider_listings")
            .upsert(
              {
                listing_id: listingId,
                provider_id: providerId,
                external_id: r.externalId,
                affiliate_url: r.url,
                is_active: true,
              },
              { onConflict: "listing_id,provider_id" }
            )
            .select("id")
            .single(),
          "provider_listing"
        );

        const taxes = r.price.taxes ?? 0;
        const { error } = await db.from("price_snapshots").insert({
          provider_listing_id: pl.id,
          base_price: r.price.base,
          taxes_and_fees: taxes,
          total_price: r.price.base + taxes,
          currency: r.price.currency ?? "INR",
          deposit: r.price.deposit ?? 0,
          cancellation_policy: r.price.cancellationPolicy ?? "Standard cancellation",
          free_cancellation: r.price.freeCancellation ?? false,
          availability_status: "available",
        });
        if (error) throw new Error(`price_snapshot: ${error.message}`);
        summary.pricesWritten++;
      } else if (r.price) {
        summary.pricesWritten++; // dry run counts what would be written
      }
    } catch (err) {
      summary.skipped.push({ index: i, reason: err instanceof Error ? err.message : "Unknown error" });
    }
  }

  if (!dryRun) {
    await db.from("ingest_runs").insert({
      source: Array.from(new Set(rows.map((r) => r.source))).join(",") || "none",
      city_slug: citySlug,
      status: summary.skipped.length === 0 ? "ok" : summary.skipped.length < rows.length ? "partial" : "error",
      rows_seen: summary.rowsSeen,
      listings_created: summary.listingsCreated,
      listings_matched: summary.listingsMatched,
      prices_written: summary.pricesWritten,
      error: summary.skipped[0]?.reason ?? null,
    });
  }

  return summary;
}
