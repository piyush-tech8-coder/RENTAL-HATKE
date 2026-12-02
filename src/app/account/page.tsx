import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AlertCircle, Lock, LogIn, ShieldCheck } from "lucide-react";
import { AccountDashboard } from "@/components/account/AccountDashboard";
import { getAccountDashboardData } from "@/lib/data/account";

export const metadata: Metadata = {
  title: "Saved Listings & Price Alerts",
  description:
    "Manage your saved Pune rentals, price-drop alerts, and claimed student discount QR coupons.",
};

async function AccountContent() {
  await connection();
  const data = await getAccountDashboardData();

  if (!data.supabaseReady || !data.user) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:px-6">
        <div className="space-y-4 rounded-2xl border border-line bg-white p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-ink">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-semibold text-ink">
            Saved Listings &amp; Price Alerts
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-ink-soft">
            Sign in with your email to bookmark Pune rentals, get alerted when a
            provider drops below your target price, and view your claimed
            student QR passes.
          </p>

          {!data.supabaseReady && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-soft p-4 text-left text-xs text-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" />
              <p>
                <strong>Supabase keys not connected yet:</strong> Populate{" "}
                <code>.env.local</code> and run the Phase 2 SQL migrations to
                activate email login and personal RLS storage.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/auth/login?next=/account"
              className="inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In with Email</span>
            </Link>
            <Link
              href="/search"
              className="inline-flex items-center gap-2 rounded-2xl border border-line bg-soft px-4 py-2.5 text-sm font-semibold text-ink hover:bg-soft"
            >
              Browse Rentals
            </Link>
          </div>

          <p className="inline-flex items-center gap-1.5 pt-2 text-xs text-ink-soft">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            Protected by PostgreSQL Row Level Security (RLS)
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <AccountDashboard
        userEmail={data.user.email}
        initialSaved={data.savedListings}
        initialAlerts={data.priceAlerts}
        initialCoupons={data.coupons}
      />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-24 animate-pulse rounded-2xl bg-line" />
          <div className="h-56 animate-pulse rounded-2xl bg-line" />
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
