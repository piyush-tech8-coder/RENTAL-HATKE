import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, GitBranch, Send } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with the Rental Hatke team.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-12 sm:px-6 sm:py-16">
      <header className="space-y-4 text-center">
        <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-soft text-ink-soft">
          <Mail className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Contact Rental Hatke
        </h1>
        <p className="mx-auto max-w-xl text-lg leading-relaxed text-ink-soft">
          We&apos;d love to hear from you — whether it&apos;s feedback, a partnership inquiry, or a missing provider.
        </p>
      </header>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-ink">General Inquiries</h2>
        <p className="mt-3 text-ink-soft">
          Email us at <a href="mailto:hello@rentalhatke.com" className="font-semibold text-ink hover:underline">
            hello@rentalhatke.com
          </a>
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          We typically respond within 1–2 business days.
        </p>
      </section>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-ink">Partnership & Provider Inquiries</h2>
        <p className="mt-3 text-ink-soft">
          Are you a rental provider in Pune (hotels, bikes, camping gear) and want to be listed?
          Email <a href="mailto:partners@rentalhatke.com" className="font-semibold text-ink hover:underline">
            partners@rentalhatke.com
          </a> with your business details and API/feed documentation.
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          We only integrate via official APIs or verified affiliate feeds — no scraping.
        </p>
      </section>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-ink">Student Discount Partners</h2>
        <p className="mt-3 text-ink-soft">
          Local Pune businesses (cafes, gear shops, co-working spaces) interested in offering student discounts:
          <a href="mailto:discounts@rentalhatke.com" className="font-semibold text-emerald-700 hover:underline">
            discounts@rentalhatke.com
          </a>
        </p>
      </section>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-ink">Bug Reports & Feature Requests</h2>
        <p className="mt-3 text-ink-soft">
          Found a bug or have a feature idea? Open an issue on our
          <a href="https://github.com/rental-hatke/rental-hatke/issues" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-ink hover:underline">
            <GitBranch className="h-4 w-4" />
            GitHub Issues
          </a>
        </p>
      </section>

      <section className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-ink">Follow Us</h2>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <a href="https://twitter.com/rentalhatke" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-2xl border border-line bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-soft">
            <Send className="h-4 w-4 text-ink-soft" />
            <span>@rentalhatke</span>
          </a>
          <a href="https://github.com/rental-hatke" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-2xl border border-line bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-soft">
            <GitBranch className="h-4 w-4 text-ink" />
            <span>GitHub</span>
          </a>
        </div>
      </section>

      <div className="text-center text-sm text-ink-soft">
        <p>
          <MapPin className="inline h-4 w-4" />
          Built for Pune, Maharashtra, India
        </p>
        <p className="mt-1">
          <Link href="/about" className="font-semibold text-ink hover:underline">About</Link>
          &nbsp;·&nbsp;
          <Link href="/disclosure" className="font-semibold text-ink hover:underline">Affiliate Disclosure</Link>
        </p>
      </div>
    </div>
  );
}