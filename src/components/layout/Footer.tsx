import { cacheLife } from "next/cache";
import Link from "next/link";
import { FOOTER_TRUST_ITEMS, PRIMARY_NAV_ITEMS } from "@/lib/navigation";

/**
 * Global site Footer with category shortcuts, transparency links, and Pune MVP info.
 * Uses Next.js 16 `"use cache"` so `new Date().getFullYear()` prerenders safely with Cache Components.
 */
export async function Footer() {
  "use cache";
  cacheLife("days");

  return (
    <footer className="mt-8 bg-ink pb-20 text-white md:pb-8">
      <div className="h-1.5 bg-gradient-to-r from-brand via-sun via-mint to-grape" />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Summary */}
          <div className="space-y-3 sm:col-span-2 lg:col-span-2">
            <p className="text-xl font-extrabold text-white">Rental Hatke <span className="text-sun">✦</span></p>
            <p className="max-w-md text-sm leading-relaxed text-white/70">
              Compare total rental prices across trusted providers in Pune, including
              taxes, deposits and cancellation rules. Local food spots and student
              discounts too.
            </p>
          </div>

          {/* Explore Links */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-sun">
              Explore
            </h3>
            <ul className="space-y-2 text-sm text-white/70">
              {PRIMARY_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Trust & Info Links */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-sun">
              Trust & Info
            </h3>
            <ul className="space-y-2 text-sm text-white/70">
              {FOOTER_TRUST_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-xs text-white/60 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Rental Hatke. Made with ♥ for Pune renters & students.</p>
          <p>
            We may earn an affiliate commission when you book through partner links, at no
            extra cost to you.
          </p>
        </div>
      </div>
    </footer>
  );
}
