#!/usr/bin/env node
/**
 * Bulk catalog importer: adds cities, listings (hotels / bikes / camping gear),
 * provider links and price snapshots from a CSV or JSON file.
 * Safe to re-run (idempotent: upserts by slug / external_id, adds a new price snapshot).
 *
 * Usage:
 *   node --env-file=.env.local scripts/import-catalog.mjs data/catalog-template.csv
 *   node --env-file=.env.local scripts/import-catalog.mjs my-listings.json --dry-run
 *
 * Required env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 *
 * Columns (CSV header row, or keys of JSON objects):
 *   city, state, category, title, area, description, max_guests,
 *   provider_slug, provider_name, provider_website, adapter_key,
 *   external_id, affiliate_url, base_price, taxes_and_fees, deposit,
 *   free_cancellation, cancellation_policy
 * category must be: hotels-homestays | bikes-scooters | camping-gear
 * adapter_key (optional, default "manual"): manual | ota-official-api |
 *   mobility-official-api | affiliate-feed
 *
 * One row = one provider's price for one listing. Put the same listing (same city + title)
 * on several rows with different providers and the site will compare them side by side.
 */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const CATEGORIES = new Set(["hotels-homestays", "bikes-scooters", "camping-gear"]);

const slugify = (s) =>
  String(s).toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  const [header, ...body] = rows;
  const keys = header.map((h) => h.trim());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

const bool = (v) => ["true", "1", "yes", "y"].includes(String(v).toLowerCase());
const num = (v, d = 0) => { const n = Number(String(v ?? "").replace(/[, ₹]/g, "")); return Number.isFinite(n) ? n : d; };

async function main() {
  const file = process.argv[2];
  const dryRun = process.argv.includes("--dry-run");
  if (!file) { console.error("Usage: node --env-file=.env.local scripts/import-catalog.mjs <file.csv|file.json> [--dry-run]"); process.exit(1); }

  const raw = readFileSync(file, "utf8");
  const records = file.endsWith(".json") ? JSON.parse(raw) : parseCsv(raw);

  // Validate first
  const errors = [];
  records.forEach((r, i) => {
    const line = i + 2;
    for (const k of ["city", "category", "title", "provider_slug", "external_id", "affiliate_url"]) {
      if (!r[k]) errors.push(`Row ${line}: missing "${k}"`);
    }
    if (r.category && !CATEGORIES.has(r.category)) errors.push(`Row ${line}: invalid category "${r.category}"`);
    if (!(num(r.base_price) > 0 || num(r.total_price) > 0)) errors.push(`Row ${line}: base_price must be > 0`);
    if (r.affiliate_url && !/^https?:\/\//.test(r.affiliate_url)) errors.push(`Row ${line}: affiliate_url must start with http(s)://`);
  });
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  console.log(`Validated ${records.length} rows.`);
  if (dryRun) { console.log("Dry run: nothing written."); return; }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) { console.error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (use --env-file=.env.local)"); process.exit(1); }
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const must = (res, what) => { if (res.error) throw new Error(`${what}: ${res.error.message}`); return res.data; };

  const { data: cats } = await db.from("categories").select("id, slug");
  const catId = new Map((cats ?? []).map((c) => [c.slug, c.id]));
  const cityCache = new Map(), provCache = new Map(), listingCache = new Map();
  let added = 0;

  for (const r of records) {
    const citySlug = slugify(r.city);
    if (!cityCache.has(citySlug)) {
      const row = must(await db.from("cities").upsert({ name: r.city, slug: citySlug, state: r.state || "India", is_active: true }, { onConflict: "slug" }).select("id").single(), "city");
      cityCache.set(citySlug, row.id);
    }
    if (!provCache.has(r.provider_slug)) {
      const row = must(await db.from("providers").upsert({
        name: r.provider_name || r.provider_slug, slug: r.provider_slug,
        adapter_key: r.adapter_key || "manual",
        website_url: r.provider_website || r.affiliate_url, is_active: true,
      }, { onConflict: "slug" }).select("id").single(), "provider");
      provCache.set(r.provider_slug, row.id);
    }

    const listingSlug = slugify(`${r.city}-${r.title}`);
    if (!listingCache.has(listingSlug)) {
      const row = must(await db.from("listings").upsert({
        city_id: cityCache.get(citySlug), category_id: catId.get(r.category),
        title: r.title, slug: listingSlug, area: r.area || r.city,
        description: r.description || r.title, max_guests: Math.max(1, num(r.max_guests, 2)), is_active: true,
      }, { onConflict: "slug" }).select("id").single(), "listing");
      listingCache.set(listingSlug, row.id);
    }
    const listingId = listingCache.get(listingSlug);
    const providerId = provCache.get(r.provider_slug);

    const pl = must(await db.from("provider_listings").upsert({
      listing_id: listingId, provider_id: providerId, external_id: r.external_id,
      affiliate_url: r.affiliate_url, is_active: true,
    }, { onConflict: "listing_id,provider_id" }).select("id").single(), "provider_listing");

    const base = num(r.base_price), taxes = num(r.taxes_and_fees);
    const total = num(r.total_price, base + taxes);
    must(await db.from("price_snapshots").insert({
      provider_listing_id: pl.id, base_price: base > 0 ? base : total - taxes,
      taxes_and_fees: taxes, total_price: total, currency: "INR", deposit: num(r.deposit),
      cancellation_policy: r.cancellation_policy || "Standard cancellation",
      free_cancellation: bool(r.free_cancellation), availability_status: "available",
    }), "price_snapshot");
    added++;
  }
  console.log(`Done. ${cityCache.size} cities, ${listingCache.size} listings, ${added} provider prices written.`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
