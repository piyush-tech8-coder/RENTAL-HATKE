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
    "Manage your saved rentals, price-drop alerts, and claimed student discount QR coupons.",
};

async function AccountContent() {
  await connection();
  const data = await getAccountDashboardData();

  if (!data.supabaseReady || !data.user) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:px-6">
        <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-neutral-100 text-neutral-900">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Saved Listings &amp; Price Alerts
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-neutral-600">
            Sign in with your mobile number or email to bookmark rentals, get alerted when a
            provider drops below your target price, and view your claimed
            student QR passes.
          </p>

          {!data.supabaseReady && (
            <div className="flex items-start gap-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-left text-xs text-neutral-950">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-600" />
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
              className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In</span>
            </Link>
            <Link
              href="/search"
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-100"
            >
              Browse Rentals
            </Link>
          </div>

          <p className="inline-flex items-center gap-1.5 pt-2 text-xs text-neutral-500">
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
        userEmail={data.user.email ?? data.user.phone ?? null}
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
          <div className="h-24 animate-pulse rounded-lg bg-neutral-200" />
          <div className="h-56 animate-pulse rounded-lg bg-neutral-200" />
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
