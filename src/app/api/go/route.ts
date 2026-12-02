import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { FALLBACK_LISTINGS } from "@/lib/data/pune-fallback";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function appendSubId(rawUrl: string, paramName: string, subId: string): string {
  try {
    const url = new URL(rawUrl);
    url.searchParams.set(paramName || "sub_id", subId);
    return url.toString();
  } catch {
    return rawUrl;
  }
}

/**
 * Affiliate click-tracking & redirect Route Handler (`/api/go`).
 *
 * Accepts `?pl=<provider_listing_id>` (or `?listingId=<id>&providerId=<id>`),
 * persists a `click_event` row with a unique `sub_id` when Supabase is configured,
 * and redirects (302) to the provider's affiliate URL.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const plParam = searchParams.get("pl");
  const listingIdParam = searchParams.get("listingId");
  const providerIdParam = searchParams.get("providerId");

  if (!plParam && (!listingIdParam || !providerIdParam)) {
    return NextResponse.json(
      { error: "Missing required parameter: pl (or listingId and providerId)" },
      { status: 400 }
    );
  }

  const subId = `rh_${randomUUID().replace(/-/g, "").slice(0, 16)}`;

  // 1. Live Supabase lookup + click_events persistence
  const canQueryLiveDb =
    isSupabaseAdminConfigured() &&
    ((plParam && UUID_REGEX.test(plParam)) ||
      (listingIdParam &&
        providerIdParam &&
        UUID_REGEX.test(listingIdParam) &&
        UUID_REGEX.test(providerIdParam)));

  if (canQueryLiveDb) {
    try {
      const admin = createAdminClient();

      let query = admin
        .from("provider_listings")
        .select(
          "id, listing_id, provider_id, affiliate_url, providers(affiliate_param)"
        )
        .eq("is_active", true);

      if (plParam) {
        query = query.eq("id", plParam);
      } else if (listingIdParam && providerIdParam) {
        query = query
          .eq("listing_id", listingIdParam)
          .eq("provider_id", providerIdParam);
      }

      const { data: plRow, error: lookupError } = await query.single();

      if (!lookupError && plRow) {
        let userId: string | null = null;
        if (isSupabaseConfigured()) {
          try {
            const serverClient = await createClient();
            const { data: authData } = await serverClient.auth.getUser();
            userId = authData.user?.id ?? null;
          } catch {
            // Anonymous clicks are valid
          }
        }

        const referrer = request.headers.get("referer");
        const userAgent = request.headers.get("user-agent");

        const { error: insertError } = await admin.from("click_events").insert({
          sub_id: subId,
          provider_listing_id: plRow.id,
          listing_id: plRow.listing_id,
          provider_id: plRow.provider_id,
          user_id: userId,
          referrer,
          user_agent: userAgent,
        });

        if (insertError) {
          console.error("Failed to record click_event:", insertError.message);
        }

        const providerRelation = Array.isArray(plRow.providers)
          ? plRow.providers[0]
          : plRow.providers;
        const affiliateParam =
          (providerRelation as { affiliate_param?: string } | null)
            ?.affiliate_param || "sub_id";

        const redirectUrl = appendSubId(
          plRow.affiliate_url as string,
          affiliateParam,
          subId
        );

        return NextResponse.redirect(redirectUrl, {
          status: 302,
          headers: { "Cache-Control": "no-store" },
        });
      }
    } catch (err) {
      console.error("Error in /api/go live flow:", err);
    }
  }

  // 2. Preview / fallback mode lookup (so buttons still work before Supabase is seeded)
  if (plParam) {
    for (const listing of FALLBACK_LISTINGS) {
      const quote = listing.quotes.find((q) => q.providerListingId === plParam);
      if (quote) {
        const redirectUrl = appendSubId(quote.affiliateUrl, "sub_id", subId);
        return NextResponse.redirect(redirectUrl, {
          status: 302,
          headers: { "Cache-Control": "no-store" },
        });
      }
    }
  }

  return NextResponse.redirect(new URL("/search", request.url), {
    status: 302,
    headers: { "Cache-Control": "no-store" },
  });
}
