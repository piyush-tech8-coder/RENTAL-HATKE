import { NextResponse } from "next/server";
import { rejectUnlessCronSecret } from "@/lib/auth/cron-secret";
import { runIngest } from "@/lib/ingest/run";
import { fetchGooglePlaces, isGooglePlacesConfigured } from "@/lib/ingest/sources/google-places";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

/**
 * POST /api/cron/ingest[?dryRun=1]
 * Discovers Kolhapur bike/hotel/camping businesses via the official Google Places API
 * and links them to listings. Run weekly from GitHub Actions (see ingest-google-places.yml).
 */
async function handle(request: Request) {
  const denied = rejectUnlessCronSecret(request);
  if (denied) return denied;

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase admin is not configured." }, { status: 503 });
  }
  if (!isGooglePlacesConfigured()) {
    return NextResponse.json(
      { error: "GOOGLE_MAPS_API_KEY is not set. Add it to enable Google Places discovery." },
      { status: 503 }
    );
  }

  const dryRun = new URL(request.url).searchParams.get("dryRun") === "1";
  try {
    const rows = await fetchGooglePlaces();
    const summary = await runIngest({ rows, citySlug: "kolhapur", dryRun });
    return NextResponse.json(summary, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Google Places ingest failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Ingest failed." },
      { status: 500 }
    );
  }
}

export const GET = handle;
export const POST = handle;
