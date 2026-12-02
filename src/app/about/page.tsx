import type { Metadata } from "next";
import Link from "next/link";
import { Building2, ShieldCheck, Users, Target } from "lucide-react";

export const metadata: Metadata = {
  title: "About Rental Hatke",
  description: "Learn about Rental Hatke's mission to bring transparent rental pricing to Pune.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-12 sm:px-6 sm:py-16">
      <header className="space-y-4 text-center">
        <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-soft text-ink">
          <Building2 className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          About Rental Hatke
        </h1>
        <p className="mx-auto max-w-xl text-lg leading-relaxed text-ink-soft">
          We&apos;re building the rental comparison platform we wished existed — starting with Pune.
        </p>
      </header>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-ink">The Problem</h2>
        <p className="mt-3 text-ink-soft">
          Renting in Pune — whether it&apos;s a hotel room, a scooter for the weekend, or camping gear for a trek —
          means juggling multiple apps, hidden taxes, surprise deposits, and unclear cancellation rules. The total
          price you see is rarely the price you pay.
        </p>
      </section>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
          <Target className="h-5 w-5 text-ink" />
          Our Approach
        </h2>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <article className="space-y-2">
            <div className="flex items-center gap-2 text-ink">
              <ShieldCheck className="h-5 w-5" />
              <h3 className="font-semibold text-ink">Total Price Transparency</h3>
            </div>
            <p className="text-sm text-ink-soft">
              We show the full cost upfront: base price + taxes & fees + security deposit. No checkout surprises.
            </p>
          </article>
          <article className="space-y-2">
            <div className="flex items-center gap-2 text-ink">
              <Users className="h-5 w-5" />
              <h3 className="font-semibold text-ink">Side-by-Side Comparison</h3>
            </div>
            <p className="text-sm text-ink-soft">
              Compare verified providers on one page — filter by price, deposit, cancellation policy, and rating.
            </p>
          </article>
          <article className="space-y-2">
            <div className="flex items-center gap-2 text-ink">
              <Target className="h-5 w-5" />
              <h3 className="font-semibold text-ink">Local-First</h3>
            </div>
            <p className="text-sm text-ink-soft">
              Built for Pune with local categories, areas, student discounts, and a guide to food spots & viewpoints.
            </p>
          </article>
          <article className="space-y-2">
            <div className="flex items-center gap-2 text-ink">
              <ShieldCheck className="h-5 w-5" />
              <h3 className="font-semibold text-ink">Privacy by Design</h3>
            </div>
            <p className="text-sm text-ink-soft">
              Your saved listings, price alerts, and coupons are protected by PostgreSQL Row Level Security.
            </p>
          </article>
        </div>
      </section>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-ink">Trust & Transparency</h2>
        <ul className="mt-4 space-y-3 text-sm text-ink-soft">
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span>We only use official provider feeds and verified partner APIs — no scraping.</span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span>Affiliate commissions (if any) are disclosed; they never affect ranking or pricing.</span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span>Data refreshes every 6 hours via automated cron jobs; timestamps shown on every price.</span>
          </li>
        </ul>
      </section>

      <div className="text-center text-sm text-ink-soft">
        <p>
          Questions? <Link href="/contact" className="font-semibold text-ink hover:underline">
            Contact us
          </Link>
        </p>
        <p className="mt-1">
          <Link href="/disclosure" className="font-semibold text-ink hover:underline">
            Affiliate Disclosure
          </Link>
        </p>
      </div>
    </div>
  );
}