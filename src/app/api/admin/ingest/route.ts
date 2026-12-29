import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin";
import { runIngest } from "@/lib/ingest/run";
import { csvToListings } from "@/lib/ingest/sources/csv";
import { slugify } from "@/lib/ingest/normalize";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

/**
 * POST /api/admin/ingest  (signed-in admin only)
 * Body: { "source": "my-partner", "citySlug": "kolhapur", "csv": "title,category,...", "dryRun": true }
 * Imports prices you are allowed to use (partner exports, affiliate reports, manual quotes).
 */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (session.status !== "authorized") {
    return NextResponse.json(
      { error: session.status === "forbidden" ? "Admins only." : "Sign in as an admin." },
      { status: session.status === "forbidden" ? 403 : 401 }
    );
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase admin is not configured." }, { status: 503 });
  }

  let body: { source?: string; citySlug?: string; csv?: string; dryRun?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const source = slugify(body.source ?? "");
  const citySlug = slugify(body.citySlug ?? "kolhapur");
  if (!source || source === "google-places") {
    return NextResponse.json({ error: 'Provide a "source" name (not google-places).' }, { status: 400 });
  }
  if (!body.csv || body.csv.length > 2_000_000) {
    return NextResponse.json({ error: 'Provide CSV text in "csv" (max 2 MB).' }, { status: 400 });
  }

  const { rows, errors } = csvToListings(body.csv, source);
  if (errors.length > 0) {
    return NextResponse.json({ error: "CSV validation failed.", details: errors.slice(0, 50) }, { status: 422 });
  }

  try {
    const summary = await runIngest({ rows, citySlug, dryRun: Boolean(body.dryRun) });
    return NextResponse.json(summary, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Ingest failed." }, { status: 500 });
  }
}
