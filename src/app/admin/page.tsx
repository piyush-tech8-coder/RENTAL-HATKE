import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  AlertTriangle,
  Bell,
  Database,
  DollarSign,
  Eye,
  ShieldAlert,
  TicketPercent,
  Users,
} from "lucide-react";
import { AdminActions } from "@/components/admin/AdminActions";
import { AdminNav } from "@/components/admin/AdminNav";
import { getAdminSession } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Rental Hatke admin dashboard (authenticated admin access required).",
  robots: { index: false, follow: false },
};

async function AdminContent() {
  await connection();
  const session = await getAdminSession();

  if (session.status === "unconfigured" || !session.adminConfigured) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-6 text-center">
          <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-neutral-600" />
          <h1 className="text-2xl font-semibold text-neutral-900">
            Admin Configuration Required
          </h1>
          <p className="mt-2 text-neutral-600">
            Configure Supabase keys including <code>SUPABASE_SERVICE_ROLE_KEY</code> in{" "}
            <code>.env.local</code> and restart the server.
          </p>
        </div>
      </div>
    );
  }

  if (session.status === "unauthenticated") {
    redirect("/auth/login?next=/admin");
  }

  if (session.status === "forbidden") {
    return (
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-rose-200 bg-rose-50/80 p-6 text-center sm:p-8">
          <ShieldAlert className="mx-auto mb-4 h-12 w-12 text-rose-600" />
          <h1 className="text-2xl font-semibold text-neutral-900">
            Admin Access Denied
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Signed in as <strong>{session.user.email ?? "unknown user"}</strong>,
            which is not authorized for admin operations.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-neutral-500">
            Add your email to <code>ADMIN_EMAILS</code> in <code>.env.local</code>{" "}
            or assign <code>app_metadata.role = &quot;admin&quot;</code> in Supabase
            Auth.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/account"
              className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
            >
              Go to Account
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const admin = createAdminClient();

  const results = await Promise.all([
    admin.from("cities").select("*", { count: "exact", head: true }),
    admin.from("categories").select("*", { count: "exact", head: true }),
    admin.from("listings").select("*", { count: "exact", head: true }),
    admin.from("providers").select("*", { count: "exact", head: true }),
    admin.from("provider_listings").select("*", { count: "exact", head: true }),
    admin.from("price_snapshots").select("*", { count: "exact", head: true }),
    admin.from("saved_listings").select("*", { count: "exact", head: true }),
    admin.from("price_alerts").select("*", { count: "exact", head: true }),
    admin.from("coupon_redemptions").select("*", { count: "exact", head: true }),
    admin.from("click_events").select("*", { count: "exact", head: true }),
  ]);

  const [
    { count: citiesCount },
    { count: categoriesCount },
    { count: listingsCount },
    { count: providersCount },
    { count: providerListingsCount },
    { count: priceSnapshotsCount },
    { count: savedListingsCount },
    { count: priceAlertsCount },
    { count: couponsCount },
    { count: clickEventsCount },
  ] = results;

  const stats = [
    { label: "Cities", value: citiesCount ?? 0, icon: Database, color: "text-neutral-900 bg-neutral-100" },
    { label: "Categories", value: categoriesCount ?? 0, icon: Database, color: "text-neutral-900 bg-neutral-100" },
    { label: "Listings", value: listingsCount ?? 0, icon: Database, color: "text-neutral-900 bg-neutral-100" },
    { label: "Providers", value: providersCount ?? 0, icon: Users, color: "text-emerald-700 bg-neutral-100" },
    { label: "Provider Listings", value: providerListingsCount ?? 0, icon: Database, color: "text-emerald-700 bg-neutral-100" },
    { label: "Price Snapshots", value: priceSnapshotsCount ?? 0, icon: DollarSign, color: "text-neutral-600 bg-neutral-50" },
    { label: "Saved Listings", value: savedListingsCount ?? 0, icon: Eye, color: "text-neutral-600 bg-neutral-50" },
    { label: "Price Alerts", value: priceAlertsCount ?? 0, icon: Bell, color: "text-neutral-600 bg-neutral-50" },
    { label: "Claimed Coupons", value: couponsCount ?? 0, icon: TicketPercent, color: "text-emerald-700 bg-neutral-100" },
    { label: "Click Events", value: clickEventsCount ?? 0, icon: Eye, color: "text-neutral-600 bg-neutral-50" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <AdminNav />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Signed in as <strong>{session.user.email}</strong> · Service role overview
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
          <span className="relative h-2 w-2 rounded-full bg-neutral-900 before:absolute before:inset-0 before:animate-ping before:rounded-full before:bg-neutral-900" />
          Live
        </span>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article
              key={stat.label}
              className="rounded-lg border border-neutral-200 bg-white p-5 transition hover:border-neutral-300"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${stat.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-sm font-semibold text-neutral-900">
                  {stat.value.toLocaleString()}
                </span>
              </div>
              <p className="mt-2 text-xs font-medium text-neutral-500">{stat.label}</p>
            </article>
          );
        })}
      </section>

      <AdminActions />
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-12 animate-pulse rounded-lg bg-neutral-200" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-lg border border-neutral-200 bg-neutral-50"
              />
            ))}
          </div>
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
