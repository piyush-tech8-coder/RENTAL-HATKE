"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellOff,
  Bookmark,
  CheckCircle2,
  LogOut,
  MapPin,
  ShieldCheck,
  Star,
  TicketPercent,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import type {
  AccountCouponItem,
  PriceAlertItem,
  SavedListingItem,
} from "@/lib/data/account";
import { createClient } from "@/lib/supabase/client";
import { formatINR } from "@/lib/utils/format";

interface AccountDashboardProps {
  userEmail: string | null;
  initialSaved: SavedListingItem[];
  initialAlerts: PriceAlertItem[];
  initialCoupons: AccountCouponItem[];
}

/**
 * Interactive Account dashboard for managing RLS-protected Saved Listings,
 * Price Alerts, and claimed Student Coupons.
 */
export function AccountDashboard({
  userEmail,
  initialSaved,
  initialAlerts,
  initialCoupons,
}: AccountDashboardProps) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [alerts, setAlerts] = useState(initialAlerts);
  const [signingOut, setSigningOut] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  async function handleRemoveSaved(listingId: string) {
    setBusyId(listingId);
    try {
      const res = await fetch("/api/saved", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId }),
      });
      if (res.ok) {
        setSaved((prev) => prev.filter((item) => item.listingId !== listingId));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleAlert(alert: PriceAlertItem) {
    setBusyId(alert.alertId);
    try {
      const res = await fetch("/api/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alertId: alert.alertId,
          isActive: !alert.isActive,
        }),
      });
      if (res.ok) {
        setAlerts((prev) =>
          prev.map((a) =>
            a.alertId === alert.alertId ? { ...a, isActive: !a.isActive } : a
          )
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteAlert(alertId: string) {
    setBusyId(alertId);
    try {
      const res = await fetch("/api/alerts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId }),
      });
      if (res.ok) {
        setAlerts((prev) => prev.filter((a) => a.alertId !== alertId));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Signed-in Profile Header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-soft px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            RLS-Protected Private Account
          </div>
          <h1 className="text-2xl font-semibold text-ink">
            {userEmail ?? "My Rental Hatke Account"}
          </h1>
          <p className="text-xs text-ink-soft">
            {saved.length} saved · {alerts.length} price alerts ·{" "}
            {initialCoupons.length} claimed coupons
          </p>
        </div>

        <button
          type="button"
          disabled={signingOut}
          onClick={() => void handleSignOut()}
          className="inline-flex items-center gap-1.5 self-start rounded-2xl border border-line bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-soft disabled:opacity-50 sm:self-auto"
        >
          <LogOut className="h-4 w-4" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </section>

      {/* Saved Listings */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
            <Bookmark className="h-5 w-5 text-ink" />
            <span>Saved Listings ({saved.length})</span>
          </h2>
          <Link
            href="/search"
            className="text-xs font-semibold text-ink hover:underline"
          >
            Explore Pune rentals →
          </Link>
        </div>

        {saved.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white p-6 text-center text-sm text-ink-soft">
            No saved listings yet. Open any listing from{" "}
            <Link href="/search" className="font-semibold text-ink hover:underline">
              Compare Rentals
            </Link>{" "}
            and click <strong>Save Listing</strong>.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((item) => (
              <article
                key={item.savedId}
                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white"
              >
                <div
                  className="relative h-36 w-full bg-soft"
                  style={{ position: "relative" }}
                >
                  <Image
                    src={item.photo}
                    alt={item.title}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="rounded-xl bg-soft px-2 py-0.5 font-semibold text-ink">
                        {item.categoryName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-ink">
                        <Star className="h-3.5 w-3.5 fill-ink text-ink-mute" />
                        {item.ratingAvg.toFixed(1)}
                      </span>
                    </div>
                    <Link
                      href={`/listings/${item.slug}`}
                      className="block text-base font-semibold text-ink hover:text-brand"
                    >
                      {item.title}
                    </Link>
                    <p className="inline-flex items-center gap-1 text-xs text-ink-soft">
                      <MapPin className="h-3 w-3" />
                      {item.area}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                    {item.cheapestPrice !== null ? (
                      <span className="text-sm font-semibold text-emerald-700">
                        {formatINR(item.cheapestPrice)}/{item.unitLabel}
                      </span>
                    ) : (
                      <span className="text-xs text-ink-mute">View prices</span>
                    )}
                    <button
                      type="button"
                      disabled={busyId === item.listingId}
                      onClick={() => void handleRemoveSaved(item.listingId)}
                      className="inline-flex items-center gap-1 rounded-2xl px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Price Alerts */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
          <Bell className="h-5 w-5 text-emerald-700" />
          <span>Price Alerts ({alerts.length})</span>
        </h2>

        {alerts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white p-6 text-center text-sm text-ink-soft">
            No active price alerts yet. Click <strong>Set Price Alert</strong> on
            any listing detail page to track drops automatically.
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.alertId}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/listings/${alert.slug}`}
                      className="text-base font-semibold text-ink hover:text-brand"
                    >
                      {alert.title}
                    </Link>
                    {alert.isTriggered && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        <CheckCircle2 className="h-3 w-3" />
                        Target Reached
                      </span>
                    )}
                    {!alert.isActive && (
                      <span className="rounded-full bg-line px-2.5 py-0.5 text-[10px] font-semibold text-ink-soft">
                        Paused
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-soft">
                    {alert.area} · Target:{" "}
                    <strong>
                      {formatINR(alert.targetPrice)}/{alert.unitLabel}
                    </strong>
                    {alert.currentCheapestPrice !== null && (
                      <>
                        {" "}
                        · Current cheapest:{" "}
                        <strong>
                          {formatINR(alert.currentCheapestPrice)}/{alert.unitLabel}
                        </strong>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === alert.alertId}
                    onClick={() => void handleToggleAlert(alert)}
                    className="inline-flex items-center gap-1 rounded-2xl border border-line bg-soft px-3 py-1.5 text-xs font-semibold text-ink hover:bg-soft"
                  >
                    {alert.isActive ? (
                      <>
                        <BellOff className="h-3.5 w-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Bell className="h-3.5 w-3.5" />
                        <span>Resume</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === alert.alertId}
                    onClick={() => void handleDeleteAlert(alert.alertId)}
                    className="inline-flex items-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Claimed Student Coupons */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
            <TicketPercent className="h-5 w-5 text-emerald-700" />
            <span>My Student Coupons ({initialCoupons.length})</span>
          </h2>
          <Link
            href="/discounts"
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Browse all deals →
          </Link>
        </div>

        {initialCoupons.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white p-6 text-center text-sm text-ink-soft">
            No student coupons claimed yet. Visit{" "}
            <Link
              href="/discounts"
              className="font-semibold text-emerald-700 hover:underline"
            >
              Student Discounts
            </Link>{" "}
            to generate your QR coupon.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {initialCoupons.map((coupon) => (
              <div
                key={coupon.id}
                className="flex items-center justify-between rounded-2xl border border-line bg-white p-4"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-ink">
                    {coupon.shopName} ({coupon.shopArea})
                  </p>
                  <p className="text-xs text-ink-soft">
                    {coupon.discountLabel} · {coupon.offerTitle}
                  </p>
                  <code className="inline-block rounded-xl bg-soft px-2 py-0.5 font-mono text-xs font-semibold text-ink">
                    {coupon.couponCode}
                  </code>
                </div>
                <span className="rounded-full bg-soft px-2.5 py-0.5 text-[10px] font-semibold text-ink">
                  {coupon.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
