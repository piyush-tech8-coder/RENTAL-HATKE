"use client";

import Link from "next/link";
import {
  AlertCircle,
  ExternalLink,
  LogIn,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
  TicketPercent,
} from "lucide-react";
import { useState } from "react";
import { CouponQRCode } from "@/components/discounts/CouponQRCode";
import { GuideImage } from "@/components/guide/GuideImage";
import type { ShopWithOffers } from "@/lib/data/guide";
import type { CouponRedemption } from "@/types/database";

interface DiscountsClientProps {
  shops: ShopWithOffers[];
  user: { id: string; email: string | null } | null;
  initialRedemptions: CouponRedemption[];
  dataSource: "supabase" | "preview";
}

function buildDemoCoupon(offerId: string, shopId: string, prefix: string): CouponRedemption {
  // Deterministic readable suffix derived from offerId so repeated clicks stay consistent
  let hash = 0;
  for (let i = 0; i < offerId.length; i++) {
    hash = (hash * 31 + offerId.charCodeAt(i)) % 900000;
  }
  const codeSuffix = String(100000 + hash).slice(0, 6);
  return {
    id: `demo-${offerId}`,
    offer_id: offerId,
    shop_id: shopId,
    user_id: "demo-student",
    coupon_code: `DEMO-${prefix.toUpperCase()}-${codeSuffix}`,
    status: "claimed",
    claimed_at: new Date().toISOString(),
    redeemed_at: null,
  };
}

/**
 * Interactive Student Discounts catalog allowing logged-in students to claim
 * unique coupon codes & QR codes per offer (with a Demo Student Pass fallback
 * before Supabase Auth login is configured in Phase 7).
 */
export function DiscountsClient({
  shops,
  user,
  initialRedemptions,
  dataSource,
}: DiscountsClientProps) {
  const [redemptionsByOffer, setRedemptionsByOffer] = useState<
    Record<string, CouponRedemption>
  >(() => {
    const map: Record<string, CouponRedemption> = {};
    for (const r of initialRedemptions) {
      map[r.offer_id] = r;
    }
    return map;
  });

  const [claimingOfferId, setClaimingOfferId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewPassIds, setPreviewPassIds] = useState<Record<string, boolean>>({});

  async function handleClaim(
    offerId: string,
    shopId: string,
    codePrefix: string
  ) {
    setErrorMsg(null);

    // If unauthenticated or running in offline preview mode, generate a local demo pass
    // so the student & shop-verification flow can still be tested immediately.
    if (!user || dataSource === "preview") {
      const demo = buildDemoCoupon(offerId, shopId, codePrefix);
      setRedemptionsByOffer((prev) => ({ ...prev, [offerId]: demo }));
      setPreviewPassIds((prev) => ({ ...prev, [offerId]: true }));
      return;
    }

    setClaimingOfferId(offerId);
    try {
      const res = await fetch("/api/discounts/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId }),
      });

      const payload = (await res.json()) as {
        redemption?: CouponRedemption;
        error?: string;
      };

      if (!res.ok || !payload.redemption) {
        setErrorMsg(payload.error || "Could not claim coupon.");
        return;
      }

      setRedemptionsByOffer((prev) => ({
        ...prev,
        [offerId]: payload.redemption!,
      }));
    } catch {
      setErrorMsg("Network error while claiming coupon. Please try again.");
    } finally {
      setClaimingOfferId(null);
    }
  }

  const claimedCount = Object.keys(redemptionsByOffer).length;

  return (
    <div className="space-y-8">
      {/* Student Session / Preview Banner */}
      {user ? (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-soft px-5 py-4 sm:flex-row sm:items-center">
          <div className="space-y-0.5 text-sm">
            <p className="font-semibold text-ink">
              Signed in as {user.email ?? "Student"}
            </p>
            <p className="text-xs text-emerald-700">
              You have claimed {claimedCount} student coupon
              {claimedCount === 1 ? "" : "s"}. Each pass links directly to your
              account in Supabase.
            </p>
          </div>
          <Link
            href="/discounts/verify"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-white px-4 py-2 text-xs font-semibold text-emerald-700 ring-1 ring-line hover:bg-soft"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Shop Partner Check</span>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-soft px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink-soft" />
            <div className="space-y-1 text-xs text-ink sm:text-sm">
              <p className="font-semibold">
                {dataSource === "preview"
                  ? "Offline Preview Mode — Demo QR Passes Active"
                  : "Sign in required for personal coupons (Demo QR preview available)"}
              </p>
              <p className="text-xs leading-relaxed text-ink">
                Real student coupons are saved per account once Supabase Auth
                login (Phase 7) is enabled. Click{" "}
                <strong>Preview Coupon &amp; QR</strong> on any offer below to
                test the QR pass and Shop Partner Check right now.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-1.5 rounded-2xl bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-ink"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Student Sign In</span>
            </Link>
            <Link
              href="/discounts/verify"
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-3.5 py-2 text-xs font-semibold text-ink ring-1 ring-line hover:bg-soft"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Shop Check</span>
            </Link>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Shop & Offers Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {shops.map((shop) => {
          const activeOffers = shop.offers.filter((o) => o.is_active);

          return (
            <article
              key={shop.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white"
            >
              <GuideImage
                src={shop.image_url}
                alt={shop.name}
                emoji="🎓"
                subtitle={`${shop.area}, ${shop.city_name}`}
                className="h-40 w-full"
              />

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-xl bg-soft px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                      {shop.shop_type}
                    </span>
                    <h2 className="mt-1 text-lg font-semibold text-ink">
                      {shop.name}
                    </h2>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-soft">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {shop.area}, {shop.city_name}
                    </p>
                  </div>

                  <a
                    href={shop.map_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-2xl border border-line bg-soft px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-soft"
                  >
                    <span>Maps</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <p className="mt-2 text-xs text-ink-soft">{shop.address}</p>

                {/* Active Offers for this Shop */}
                <div className="mt-4 space-y-4">
                  {activeOffers.map((offer) => {
                    const claimed = redemptionsByOffer[offer.id];
                    const isClaiming = claimingOfferId === offer.id;
                    const isPreview = Boolean(previewPassIds[offer.id]);

                    return (
                      <div
                        key={offer.id}
                        className="rounded-2xl border border-line bg-soft p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                            <Tag className="h-4 w-4 shrink-0 text-emerald-700" />
                            <span>{offer.title}</span>
                          </div>
                          <span className="shrink-0 rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">
                            {offer.discount_label}
                          </span>
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-ink">
                          {offer.description}
                        </p>
                        <p className="mt-1 text-[11px] text-ink-soft">
                          {offer.terms}
                        </p>

                        {claimed ? (
                          <CouponQRCode
                            couponCode={claimed.coupon_code}
                            shopId={shop.id}
                            shopName={shop.name}
                            offerTitle={offer.title}
                            status={claimed.status}
                            claimedAt={claimed.claimed_at}
                            redeemedAt={claimed.redeemed_at}
                            isPreview={isPreview}
                          />
                        ) : (
                          <button
                            type="button"
                            disabled={isClaiming}
                            onClick={() =>
                              handleClaim(offer.id, shop.id, offer.code_prefix)
                            }
                            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-ink disabled:opacity-60"
                          >
                            {user && dataSource === "supabase" ? (
                              <>
                                <TicketPercent className="h-4 w-4" />
                                <span>
                                  {isClaiming
                                    ? "Generating code & QR..."
                                    : "Claim Coupon & QR Code"}
                                </span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="h-4 w-4" />
                                <span>Preview Coupon &amp; QR Code</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
