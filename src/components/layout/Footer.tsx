import { cacheLife } from "next/cache";
import Link from "next/link";
import { FOOTER_TRUST_ITEMS, PRIMARY_NAV_ITEMS } from "@/lib/navigation";

/**
 * Global site Footer with category shortcuts and transparency links.
 * Uses Next.js 16 `"use cache"` so `new Date().getFullYear()` prerenders safely with Cache Components.
 */
export async function Footer() {
  "use cache";
  cacheLife("days");

  return (
    <footer className="border-t border-neutral-200 bg-white pb-20 md:pb-8">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Summary */}
          <div className="space-y-3 sm:col-span-2 lg:col-span-2">
            <p className="text-base font-semibold text-neutral-900">Rental Hatke</p>
            <p className="max-w-md text-sm leading-relaxed text-neutral-500">
              Compare total bike and rental prices across providers in India, including taxes, deposits and cancellation rules. Local food spots and student
              discounts too.
            </p>
          </div>

          {/* Explore Links */}
          <div>
            <h3 className="mb-3 text-sm font-medium text-neutral-900">
              Explore
            </h3>
            <ul className="space-y-2 text-sm text-neutral-500">
              {PRIMARY_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-neutral-900">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Trust & Info Links */}
          <div>
            <h3 className="mb-3 text-sm font-medium text-neutral-900">
              Trust & Info
            </h3>
            <ul className="space-y-2 text-sm text-neutral-500">
              {FOOTER_TRUST_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-neutral-900">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-neutral-100 pt-6 text-xs text-neutral-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Rental Hatke. Built for riders, renters & students across India.</p>
          <p>
            We may earn an affiliate commission when you book through partner links, at no
            extra cost to you.
          </p>
        </div>
      </div>
    </footer>
  );
}
