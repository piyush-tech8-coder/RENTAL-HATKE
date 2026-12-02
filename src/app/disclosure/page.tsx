import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, FileText, Link as LinkIcon } from "lucide-react";

export const metadata: Metadata = {
  title: "Affiliate Disclosure",
  description: "Rental Hatke's affiliate partnership transparency and disclosure policy.",
};

export default function DisclosurePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-12 sm:px-6 sm:py-16">
      <header className="space-y-4 text-center">
        <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-soft text-emerald-700">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Affiliate Disclosure
        </h1>
        <p className="mx-auto max-w-xl text-lg leading-relaxed text-ink-soft">
          Transparency about how Rental Hatke earns revenue and how it affects you.
        </p>
      </header>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
          <FileText className="h-5 w-5 text-emerald-700" />
          How We Make Money
        </h2>
        <div className="mt-4 space-y-4 text-ink-soft">
          <p>
            Rental Hatke is a free-to-use comparison platform. We may earn a commission when you book through
            partner links on our site. This comes at <strong>no extra cost to you</strong> — the price you see
            is the same price you&apos;d pay booking directly.
          </p>
          <p>
            These commissions help cover our infrastructure costs (servers, database, API fees) and allow us to
            keep the platform free for renters.
          </p>
        </div>
      </section>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
          <LinkIcon className="h-5 w-5 text-emerald-700" />
          How Affiliate Links Work
        </h2>
        <div className="mt-4 space-y-4 text-ink-soft">
           <p>
             When you click <strong>&ldquo;Book on [Provider]&rdquo;</strong> on a listing, you&apos;re redirected through
             our <code>/api/go</code> endpoint. This endpoint:
           </p>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>Generates a unique <code>sub_id</code> for click tracking (no personal data).</li>
            <li>Logs the click event (referrer, user-agent) for analytics.</li>
            <li>Appends the <code>sub_id</code> to the provider&apos;s affiliate URL.</li>
            <li>Redirects you to the provider&apos;s booking page.</li>
          </ol>
          <p>
            The provider attributes the booking to Rental Hatke via the <code>sub_id</code> and may pay us a
            commission based on their affiliate program terms.
          </p>
        </div>
      </section>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
          <ShieldCheck className="h-5 w-5 text-emerald-700" />
          What This Does NOT Affect
        </h2>
        <ul className="mt-4 space-y-3 text-ink-soft">
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span>
              <strong>Ranking order:</strong> Listings are sorted by total price, rating, savings, or recency —
              never by commission rate.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span>
              <strong>Price displayed:</strong> We show the exact same total price (base + taxes + fees) that
              the provider offers.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span>
              <strong>Provider inclusion:</strong> We aim to include all verified providers in a category.
              Missing a provider? <Link href="/contact" className="text-ink hover:underline">
                Let us know
              </Link>.
            </span>
          </li>
        </ul>
      </section>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-ink">Current Partners</h2>
        <p className="mt-3 text-ink-soft">
          As of this writing, our Pune MVP includes these verified providers:
        </p>
        <ul className="mt-3 space-y-2 text-ink-soft">
          <li><strong>StayBazaar</strong> — Hotels & Homestays</li>
          <li><strong>PuneYatra Stays</strong> — Hotels & Homestays</li>
          <li><strong>RideOn Pune</strong> — Bikes & Scooters</li>
          <li><strong>Sahyadri Outdoors</strong> — Bikes, Camping Gear & Outdoor Rentals</li>
        </ul>
        <p className="mt-3 text-sm text-ink-soft">
          Partner list may expand. Commission rates vary by provider and are not publicly disclosed.
        </p>
      </section>

      <div className="text-center text-sm text-ink-soft">
        <p>
          Last updated: <time dateTime="2026-12-01">December 2026</time>
        </p>
        <p className="mt-1">
          <Link href="/about" className="font-semibold text-ink hover:underline">
            About Rental Hatke
          </Link>
          &nbsp;·&nbsp;
          <Link href="/contact" className="font-semibold text-ink hover:underline">
            Contact
          </Link>
        </p>
      </div>
    </div>
  );
}