// Server-side data layer for Phase 6 Student Discounts & Shop Verification.

import { getShopsWithOffers, type ShopWithOffers } from "@/lib/data/guide";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { CouponRedemption } from "@/types/database";

export interface DiscountsPageData {
  shops: ShopWithOffers[];
  user: { id: string; email: string | null } | null;
  redemptions: CouponRedemption[];
  dataSource: "supabase" | "preview";
}

export interface VerifyShopOption {
  id: string;
  slug: string;
  name: string;
  area: string;
  shopType: string;
}

/**
 * Loads partner shops + active student offers, current auth session (if logged in),
 * and the student's existing claimed/redeemed coupons.
 */
export async function getDiscountsPageData(
  citySlug = "pune"
): Promise<DiscountsPageData> {
  const { shops, dataSource } = await getShopsWithOffers(citySlug);

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: rows } = await supabase
          .from("coupon_redemptions")
          .select("*")
          .eq("user_id", user.id)
          .order("claimed_at", { ascending: false });

        return {
          shops,
          user: { id: user.id, email: user.email ?? null },
          redemptions: (rows ?? []) as CouponRedemption[],
          dataSource,
        };
      }
    } catch {
      // Unauthenticated or unconfigured — fall through cleanly
    }
  }

  return {
    shops,
    user: null,
    redemptions: [],
    dataSource,
  };
}

/**
 * Loads safe shop selector options for the shop-owner verification page (`/discounts/verify`).
 * Never exposes `owner_pin_hash`.
 */
export async function getVerifyShopOptions(
  citySlug = "pune"
): Promise<{ shops: VerifyShopOption[]; dataSource: "supabase" | "preview" }> {
  const { shops, dataSource } = await getShopsWithOffers(citySlug);
  return {
    shops: shops.map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      area: s.area,
      shopType: s.shop_type,
    })),
    dataSource,
  };
}
