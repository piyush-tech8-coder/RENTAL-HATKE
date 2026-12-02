import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { FALLBACK_SHOPS } from "@/lib/data/guide-fallback";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function hashesMatch(hexA: string, hexB: string): boolean {
  try {
    const a = Buffer.from(hexA, "hex");
    const b = Buffer.from(hexB, "hex");
    if (a.length === 0 || a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

interface VerifyRequestBody {
  couponCode?: string;
  shopId?: string;
  pin?: string;
  action?: "check" | "redeem";
}

/**
 * POST /api/discounts/verify
 * Partner shop-owner verification endpoint. Checks shop PIN against `owner_pin_hash`,
 * validates the student's coupon code, and records redemption in `coupon_redemptions`.
 */
export async function POST(request: Request) {
  let body: VerifyRequestBody;
  try {
    body = (await request.json()) as VerifyRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const couponCode = (body.couponCode ?? "").trim().toUpperCase();
  const shopId = (body.shopId ?? "").trim();
  const pin = (body.pin ?? "").trim();
  const action = body.action === "check" ? "check" : "redeem";

  if (!couponCode || !shopId || !pin) {
    return NextResponse.json(
      { error: "Please enter shop, coupon code, and shop PIN." },
      { status: 400 }
    );
  }

  const pinHash = sha256Hex(pin);

  // 1. Live Supabase verification using Service Role (bypasses RLS safely after PIN check)
  if (isSupabaseAdminConfigured() && UUID_REGEX.test(shopId)) {
    try {
      const admin = createAdminClient();

      const { data: shop, error: shopError } = await admin
        .from("shops")
        .select("id, name, area, owner_pin_hash, is_active")
        .eq("id", shopId)
        .maybeSingle();

      if (shopError || !shop || !shop.is_active) {
        return NextResponse.json(
          { error: "Selected partner shop was not found." },
          { status: 404 }
        );
      }

      if (!hashesMatch(pinHash, shop.owner_pin_hash as string)) {
        return NextResponse.json(
          { error: "Incorrect shop verification PIN." },
          { status: 403 }
        );
      }

      const { data: redemption, error: lookupError } = await admin
        .from("coupon_redemptions")
        .select("*, offers(title, discount_label, terms, valid_until)")
        .eq("coupon_code", couponCode)
        .maybeSingle();

      if (lookupError || !redemption) {
        return NextResponse.json(
          { error: `Coupon code "${couponCode}" was not found.` },
          { status: 404 }
        );
      }

      if (redemption.shop_id !== shop.id) {
        return NextResponse.json(
          {
            error: `Coupon "${couponCode}" belongs to a different partner shop, not ${shop.name}.`,
          },
          { status: 403 }
        );
      }

      const offerRel = Array.isArray(redemption.offers)
        ? redemption.offers[0]
        : redemption.offers;
      const offer = offerRel as {
        title?: string;
        discount_label?: string;
        terms?: string;
        valid_until?: string;
      } | null;

      if (
        offer?.valid_until &&
        new Date(offer.valid_until).getTime() < Date.now()
      ) {
        if (redemption.status === "claimed") {
          await admin
            .from("coupon_redemptions")
            .update({ status: "expired" })
            .eq("id", redemption.id);
        }
        return NextResponse.json(
          { error: `Coupon "${couponCode}" has expired.` },
          { status: 410 }
        );
      }

      if (redemption.status === "expired") {
        return NextResponse.json(
          { error: `Coupon "${couponCode}" is expired.` },
          { status: 410 }
        );
      }

      if (redemption.status === "redeemed") {
        return NextResponse.json(
          {
            ok: false,
            alreadyRedeemed: true,
            error: `Coupon "${couponCode}" was already redeemed.`,
            redemption: {
              id: redemption.id,
              couponCode: redemption.coupon_code,
              status: redemption.status,
              claimedAt: redemption.claimed_at,
              redeemedAt: redemption.redeemed_at,
              offerTitle: offer?.title ?? "Student Offer",
              discountLabel: offer?.discount_label ?? "Discount",
              shopName: shop.name,
            },
          },
          { status: 409 }
        );
      }

      if (action === "check") {
        return NextResponse.json({
          ok: true,
          previewMode: false,
          message: "Coupon is valid and ready to redeem.",
          redemption: {
            id: redemption.id,
            couponCode: redemption.coupon_code,
            status: redemption.status,
            claimedAt: redemption.claimed_at,
            redeemedAt: redemption.redeemed_at,
            offerTitle: offer?.title ?? "Student Offer",
            discountLabel: offer?.discount_label ?? "Discount",
            shopName: shop.name,
          },
        });
      }

      const nowIso = new Date().toISOString();
      const { data: updated, error: updateError } = await admin
        .from("coupon_redemptions")
        .update({ status: "redeemed", redeemed_at: nowIso })
        .eq("id", redemption.id)
        .eq("status", "claimed")
        .select("*")
        .single();

      if (updateError || !updated) {
        return NextResponse.json(
          { error: "Failed to record redemption. Please try again." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        previewMode: false,
        message: "Coupon verified and marked as redeemed!",
        redemption: {
          id: updated.id,
          couponCode: updated.coupon_code,
          status: updated.status,
          claimedAt: updated.claimed_at,
          redeemedAt: updated.redeemed_at,
          offerTitle: offer?.title ?? "Student Offer",
          discountLabel: offer?.discount_label ?? "Discount",
          shopName: shop.name,
        },
      });
    } catch (err) {
      console.error("Error verifying coupon:", err);
      return NextResponse.json(
        { error: "Unexpected error while verifying coupon." },
        { status: 500 }
      );
    }
  }

  // 2. Offline Preview verification (Demo PIN = '1234', matching 002_seed_pune.sql)
  const fallbackShop = FALLBACK_SHOPS.find((s) => s.id === shopId);
  if (!fallbackShop) {
    return NextResponse.json(
      { error: "Selected partner shop was not found in preview catalog." },
      { status: 404 }
    );
  }

  if (!hashesMatch(pinHash, sha256Hex("1234"))) {
    return NextResponse.json(
      { error: "Incorrect shop PIN. (Hint: seeded demo PIN is 1234)" },
      { status: 403 }
    );
  }

  const matchedOffer = fallbackShop.offers.find(
    (o) =>
      couponCode.startsWith(`${o.code_prefix}-`) ||
      couponCode.startsWith(`DEMO-${o.code_prefix}-`)
  );

  if (!matchedOffer) {
    return NextResponse.json(
      {
        error: `No matching offer at ${fallbackShop.name} for code "${couponCode}".`,
      },
      { status: 404 }
    );
  }

  const nowIso = new Date().toISOString();
  return NextResponse.json({
    ok: true,
    previewMode: true,
    message:
      action === "check"
        ? "Preview check passed — coupon format matches this shop."
        : "Preview redemption simulated! Connect Supabase to persist redemptions.",
    redemption: {
      id: `preview-${couponCode}`,
      couponCode,
      status: action === "check" ? "claimed" : "redeemed",
      claimedAt: nowIso,
      redeemedAt: action === "check" ? null : nowIso,
      offerTitle: matchedOffer.title,
      discountLabel: matchedOffer.discount_label,
      shopName: fallbackShop.name,
    },
  });
}
