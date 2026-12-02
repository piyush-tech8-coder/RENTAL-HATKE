import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

/**
 * POST /api/ingest/prices
 *
 * Push-based price ingestion for partners / affiliate feeds / Google Sheets (Apps Script).
 * Authorization: Bearer <CRON_SECRET>
 *
 * Body:
 * {
 *   "rows": [
 *     { "provider_slug": "staybazaar", "external_id": "SB-1001",
 *       "base_price": 3200, "taxes_and_fees": 384, "total_price": 3584,
 *       "deposit": 0, "free_cancellation": true,
 *       "cancellation_policy": "Free until 24h before",
 *       "availability": "available" }
 *   ]
 * }
 * Rows must match an existing provider_listings row (provider slug + external_id).
 */

const MAX_ROWS = 500;
const AVAIL = new Set(["available", "limited", "sold_out"]);

function authorized(request: Request): boolean {
  const expected = (process.env.CRON_SECRET ?? "").trim();
  if (!expected || expected === "replace-with-a-long-random-secret") return false;
  const header = request.headers.get("authorization") ?? "";
  const provided = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : (request.headers.get("x-cron-secret") ?? "").trim();
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

const toNum = (v: unknown, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};

export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase admin is not configured." }, { status: 503 });
  }

  let body: { rows?: Array<Record<string, unknown>> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (rows.length === 0 || rows.length > MAX_ROWS) {
    return NextResponse.json(
      { error: `Send between 1 and ${MAX_ROWS} rows.` },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const slugs = Array.from(new Set(rows.map((r) => String(r.provider_slug ?? ""))));
  const { data: provs, error: provErr } = await admin
    .from("providers")
    .select("id, slug")
    .in("slug", slugs);
  if (provErr) return NextResponse.json({ error: provErr.message }, { status: 500 });

  const provIdBySlug = new Map((provs ?? []).map((p) => [p.slug as string, p.id as string]));
  const { data: pls, error: plErr } = await admin
    .from("provider_listings")
    .select("id, provider_id, external_id")
    .in("provider_id", Array.from(provIdBySlug.values()));
  if (plErr) return NextResponse.json({ error: plErr.message }, { status: 500 });

  const plKey = new Map(
    (pls ?? []).map((p) => [`${p.provider_id}::${p.external_id}`, p.id as string])
  );

  const nowIso = new Date().toISOString();
  const inserts: Array<Record<string, unknown>> = [];
  const rejected: Array<{ index: number; reason: string }> = [];

  rows.forEach((r, index) => {
    const provId = provIdBySlug.get(String(r.provider_slug ?? ""));
    const plId = provId ? plKey.get(`${provId}::${String(r.external_id ?? "")}`) : undefined;
    if (!plId) return rejected.push({ index, reason: "Unknown provider_slug/external_id" });

    const base = toNum(r.base_price);
    const taxes = toNum(r.taxes_and_fees);
    const total = toNum(r.total_price, base + taxes);
    if (total <= 0) return rejected.push({ index, reason: "Price must be greater than 0" });

    const avail = String(r.availability ?? "available");
    inserts.push({
      provider_listing_id: plId,
      base_price: base > 0 ? base : total - taxes,
      taxes_and_fees: taxes,
      total_price: total,
      currency: String(r.currency ?? "INR"),
      deposit: toNum(r.deposit),
      cancellation_policy: String(r.cancellation_policy ?? "Standard cancellation"),
      free_cancellation: Boolean(r.free_cancellation),
      availability_status: AVAIL.has(avail) ? avail : "available",
      fetched_at: nowIso,
    });
  });

  if (inserts.length > 0) {
    const { error } = await admin.from("price_snapshots").insert(inserts);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { inserted: inserts.length, rejected },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
