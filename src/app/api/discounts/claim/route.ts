import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function generateCouponCode(prefix: string): string {
  const bytes = randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  const cleanPrefix = prefix.replace(/[^A-Z0-9]/gi, "").toUpperCase() || "RH";
  return `${cleanPrefix}-${suffix}`;
}

/**
 * POST /api/discounts/claim
 * Claims a student coupon code (and QR payload) for the authenticated user on a given `offerId`.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error: "Supabase is not configured yet. Use preview mode on /discounts.",
        code: "SUPABASE_UNCONFIGURED",
      },
      { status: 503 }
    );
  }

  let offerId = "";
  try {
    const body = (await request.json()) as { offerId?: string };
    offerId = (body.offerId ?? "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!UUID_REGEX.test(offerId)) {
    return NextResponse.json({ error: "Valid offerId is required." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Please sign in as a student to claim a coupon." },
      { status: 401 }
    );
  }

  // 1. Check if student already claimed this offer (idempotent per user & offer)
  const { data: existing } = await supabase
    .from("coupon_redemptions")
    .select("*")
    .eq("offer_id", offerId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ redemption: existing, alreadyClaimed: true });
  }

  // 2. Load the offer and verify validity
  const { data: offer, error: offerError } = await supabase
    .from("offers")
    .select("id, shop_id, code_prefix, valid_until, max_redemptions, is_active")
    .eq("id", offerId)
    .eq("is_active", true)
    .maybeSingle();

  if (offerError || !offer) {
    return NextResponse.json(
      { error: "Offer not found or no longer active." },
      { status: 404 }
    );
  }

  if (new Date(offer.valid_until as string).getTime() < Date.now()) {
    return NextResponse.json(
      { error: "This student offer has expired." },
      { status: 410 }
    );
  }

  // 3. Enforce max_redemptions cap when Service Role is available
  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createAdminClient();
      const { count } = await admin
        .from("coupon_redemptions")
        .select("id", { count: "exact", head: true })
        .eq("offer_id", offer.id);

      if (
        typeof count === "number" &&
        count >= Number(offer.max_redemptions ?? 500)
      ) {
        return NextResponse.json(
          { error: "Maximum redemptions reached for this offer." },
          { status: 409 }
        );
      }
    } catch {
      // Do not fail claim if count check is unavailable
    }
  }

  // 4. Insert claimed coupon under the authenticated student's RLS policy
  const couponCode = generateCouponCode(offer.code_prefix as string);

  const { data: created, error: insertError } = await supabase
    .from("coupon_redemptions")
    .insert({
      offer_id: offer.id,
      shop_id: offer.shop_id,
      user_id: user.id,
      coupon_code: couponCode,
      status: "claimed",
    })
    .select("*")
    .single();

  if (insertError || !created) {
    return NextResponse.json(
      { error: insertError?.message || "Could not claim coupon right now." },
      { status: 500 }
    );
  }

  return NextResponse.json({ redemption: created, alreadyClaimed: false }, { status: 201 });
}
