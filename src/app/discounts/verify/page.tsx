import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { VerifyCouponForm } from "@/components/discounts/VerifyCouponForm";
import { getVerifyShopOptions } from "@/lib/data/discounts";

export const metadata: Metadata = {
  title: "Shop Partner Check — Verify Student Coupons",
  description:
    "Partner shop verification portal to check student coupon codes and record redemptions in Rental Hatke.",
};

type VerifyPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getSingle(
  raw: Record<string, string | string[] | undefined>,
  key: string
): string | undefined {
  const val = raw[key];
  return Array.isArray(val) ? val[0] : val;
}

async function VerifyContent({ searchParams }: VerifyPageProps) {
  await connection();
  const [rawParams, shopData] = await Promise.all([
    searchParams,
    getVerifyShopOptions("pune"),
  ]);

  const initialCode = getSingle(rawParams, "code") ?? "";
  const initialShopId = getSingle(rawParams, "shop");

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/discounts"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Student Discounts
        </Link>
        <span className="rounded-full bg-soft px-3 py-1 text-xs font-medium text-ink-soft">
          {shopData.dataSource === "supabase" ? "Live DB" : "Offline Preview"}
        </span>
      </div>

      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-soft px-3 py-1 text-xs font-semibold text-ink">
          <ShieldCheck className="h-3.5 w-3.5" />
          Partner Shop Portal
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Verify &amp; Redeem Student Coupon
        </h1>
        <p className="text-sm text-ink-soft">
          Scan the student&apos;s QR code or enter their coupon code along with
          your shop PIN to validate and record the redemption.
        </p>
      </div>

      <VerifyCouponForm
        shops={shopData.shops}
        initialShopId={initialShopId}
        initialCode={initialCode}
        dataSource={shopData.dataSource}
      />
    </div>
  );
}

export default function VerifyCouponPage({ searchParams }: VerifyPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-10 w-64 animate-pulse rounded-2xl bg-line" />
          <div className="h-72 animate-pulse rounded-2xl bg-line" />
        </div>
      }
    >
      <VerifyContent searchParams={searchParams} />
    </Suspense>
  );
}
