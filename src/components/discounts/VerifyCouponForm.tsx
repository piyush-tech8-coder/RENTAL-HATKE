"use client";

import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  SearchCheck,
  ShieldCheck,
  Store,
  Ticket,
} from "lucide-react";
import { useState } from "react";
import type { VerifyShopOption } from "@/lib/data/discounts";

interface VerifyCouponFormProps {
  shops: VerifyShopOption[];
  initialShopId?: string;
  initialCode?: string;
  dataSource: "supabase" | "preview";
}

interface VerifiedRedemptionResult {
  id: string;
  couponCode: string;
  status: string;
  claimedAt: string;
  redeemedAt: string | null;
  offerTitle: string;
  discountLabel: string;
  shopName: string;
}

interface VerifyApiResponse {
  ok?: boolean;
  previewMode?: boolean;
  alreadyRedeemed?: boolean;
  message?: string;
  error?: string;
  redemption?: VerifiedRedemptionResult;
}

/**
 * Partner shop-owner verification tool (`/discounts/verify`).
 * Validates shop PIN (`owner_pin_hash`) server-side and marks coupons redeemed in `coupon_redemptions`.
 */
export function VerifyCouponForm({
  shops,
  initialShopId,
  initialCode = "",
  dataSource,
}: VerifyCouponFormProps) {
  const defaultShop =
    shops.find((s) => s.id === initialShopId)?.id ?? shops[0]?.id ?? "";

  const [shopId, setShopId] = useState(defaultShop);
  const [couponCode, setCouponCode] = useState(initialCode.toUpperCase());
  const [pin, setPin] = useState("");
  const [loadingAction, setLoadingAction] = useState<"check" | "redeem" | null>(
    null
  );
  const [result, setResult] = useState<VerifyApiResponse | null>(null);
  const [history, setHistory] = useState<VerifiedRedemptionResult[]>([]);

  async function submitVerification(action: "check" | "redeem") {
    setLoadingAction(action);
    setResult(null);

    try {
      const res = await fetch("/api/discounts/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId,
          couponCode: couponCode.trim().toUpperCase(),
          pin: pin.trim(),
          action,
        }),
      });

      const payload = (await res.json()) as VerifyApiResponse;
      setResult(payload);

      if (payload.ok && payload.redemption && action === "redeem") {
        setHistory((prev) => [
          payload.redemption!,
          ...prev.filter((item) => item.couponCode !== payload.redemption!.couponCode),
        ]);
      }
    } catch {
      setResult({
        ok: false,
        error: "Network error while checking coupon code. Please retry.",
      });
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitVerification("redeem");
        }}
        className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Shop Selector */}
          <label className="block space-y-1.5 sm:col-span-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Store className="h-3.5 w-3.5 text-ink" />
              Partner Shop
            </span>
            <select
              value={shopId}
              onChange={(e) => setShopId(e.target.value)}
              required
              className="w-full rounded-2xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
            >
              {shops.map((shop) => (
                <option key={shop.id} value={shop.id}>
                  {shop.name} ({shop.area})
                </option>
              ))}
            </select>
          </label>

          {/* Coupon Code */}
          <label className="block space-y-1.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Ticket className="h-3.5 w-3.5 text-emerald-700" />
              Student Coupon Code
            </span>
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="e.g. RHFC20-A7K9P2"
              required
              className="w-full rounded-2xl border border-line px-3.5 py-2.5 font-mono text-sm text-ink focus:border-brand focus:outline-none"
            />
          </label>

          {/* Shop Owner PIN */}
          <label className="block space-y-1.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <KeyRound className="h-3.5 w-3.5 text-ink-soft" />
              Shop Verification PIN
            </span>
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter 4-digit shop PIN"
              required
              className="w-full rounded-2xl border border-line px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </label>
        </div>

        <p className="rounded-2xl bg-soft px-3.5 py-2.5 text-xs text-ink-soft">
          {dataSource === "preview"
            ? "Offline Preview Mode: Demo PIN for seeded Pune shops is 1234. Use any Demo code generated on /discounts."
            : "Live DB Mode: Seeded Pune partner shops use demo PIN 1234 unless updated in Supabase."}
        </p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            disabled={loadingAction !== null || !couponCode.trim() || !pin.trim()}
            onClick={() => void submitVerification("check")}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-soft disabled:opacity-50"
          >
            <SearchCheck className="h-4 w-4" />
            <span>
              {loadingAction === "check" ? "Checking..." : "Check Validity"}
            </span>
          </button>

          <button
            type="submit"
            disabled={loadingAction !== null || !couponCode.trim() || !pin.trim()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ink disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>
              {loadingAction === "redeem"
                ? "Recording redemption..."
                : "Verify & Mark Redeemed"}
            </span>
          </button>
        </div>
      </form>

      {/* Result Feedback Card */}
      {result && (
        <div
          role="status"
          className={`rounded-2xl border p-5 ${
            result.ok
              ? "border-line bg-soft text-ink"
              : "border-rose-300 bg-rose-50/80 text-rose-950"
          }`}
        >
          <div className="flex items-start gap-3">
            {result.ok ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            )}
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold">
                {result.ok ? result.message : result.error}
              </p>
              {result.redemption && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <span className="rounded-xl bg-white px-2.5 py-1 font-mono font-semibold ring-1 ring-line">
                    {result.redemption.couponCode}
                  </span>
                  <span className="rounded-xl bg-white px-2.5 py-1 font-semibold ring-1 ring-line">
                    {result.redemption.discountLabel} ·{" "}
                    {result.redemption.offerTitle}
                  </span>
                  <span className="rounded-full bg-brand px-2.5 py-0.5 font-semibold text-white">
                    {result.redemption.status}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Recent Redemptions in Current Shift */}
      {history.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">
            Redeemed in This Session
          </h2>
          <ul className="divide-y divide-line text-xs">
            {history.map((item) => (
              <li
                key={item.couponCode}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="space-y-0.5">
                  <span className="font-mono font-semibold text-ink">
                    {item.couponCode}
                  </span>
                  <p className="text-ink-soft">
                    {item.shopName} — {item.offerTitle}
                  </p>
                </div>
                <span className="rounded-full bg-soft px-2.5 py-0.5 font-semibold text-emerald-700">
                  {item.discountLabel} · Redeemed
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
