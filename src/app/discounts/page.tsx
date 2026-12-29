import { getSelectedCity } from "@/lib/city-server";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShieldCheck, TicketPercent } from "lucide-react";
import { DiscountsClient } from "@/components/discounts/DiscountsClient";
import { getDiscountsPageData } from "@/lib/data/discounts";

export const metadata: Metadata = {
  title: "Student Discounts & QR Coupons",
  description:
    "Claim verified student coupon codes and QR passes at local cafes, camping gear stores, and bike rentals.",
};

async function DiscountsContent() {
  await connection();
  const { shops, user, redemptions, dataSource } =
    await getDiscountsPageData((await getSelectedCity()).slug);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-soft px-3 py-1 text-xs font-semibold text-emerald-700">
            <TicketPercent className="h-3.5 w-3.5" />
            Student Perks
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Student Discounts &amp; QR Passes
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-soft">
            Claim one unique coupon code and scannable QR pass per offer, then
            show it with your college ID at the partner shop counter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-soft px-3 py-1 text-xs font-medium text-ink-soft">
            {dataSource === "supabase" ? "Live DB" : "Offline Preview"}
          </span>
          <Link
            href="/discounts/verify"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-soft"
          >
            <ShieldCheck className="h-4 w-4 text-ink" />
            <span>Shop Owner Verify</span>
          </Link>
        </div>
      </div>

      <DiscountsClient
        shops={shops}
        user={user}
        initialRedemptions={redemptions}
        dataSource={dataSource}
      />
    </div>
  );
}

export default function DiscountsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-12 w-72 animate-pulse rounded-lg bg-line" />
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="h-80 animate-pulse rounded-lg bg-line" />
            <div className="h-80 animate-pulse rounded-lg bg-line" />
          </div>
        </div>
      }
    >
      <DiscountsContent />
    </Suspense>
  );
}
