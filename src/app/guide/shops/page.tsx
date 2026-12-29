import { getSelectedCity } from "@/lib/city-server";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, TicketPercent } from "lucide-react";
import { ShopDiscountCard } from "@/components/guide/ShopDiscountCard";
import { getShopsWithOffers } from "@/lib/data/guide";

export const metadata: Metadata = {
  title: "Student Discount Shops",
  description: "Student discounts at partner shops in your city.",
};

async function ShopsContent() {
  await connection();
  const city = await getSelectedCity();
  const { shops, dataSource } = await getShopsWithOffers(city.slug);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/guide"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to City Guide
        </Link>
        <span className="rounded-full bg-soft px-3 py-1 text-xs font-medium text-ink-soft">
          {dataSource === "supabase" ? "Live DB & Storage" : "Offline Preview"}
        </span>
      </div>

      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-soft px-3 py-1 text-xs font-semibold text-emerald-700">
          <TicketPercent className="h-3.5 w-3.5" />
          Student Discounts · {city.name}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Partner Shops with Student Deals
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-soft">
          Partner cafes, camping outfitters, and bike accessory shops in {city.name}
          offering student perks. Coupon &amp; QR pass claiming arrives in Phase 6.
        </p>
      </div>

      {/* Shop cards */}
      {shops.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {shops.map((shop) => (
            <ShopDiscountCard key={shop.id} shop={shop} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-soft">
          No active student discount shops found right now.
        </p>
      )}
    </div>
  );
}

export default function ShopsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-10 w-64 animate-pulse rounded-lg bg-line" />
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="h-72 animate-pulse rounded-lg bg-line" />
            <div className="h-72 animate-pulse rounded-lg bg-line" />
          </div>
        </div>
      }
    >
      <ShopsContent />
    </Suspense>
  );
}
