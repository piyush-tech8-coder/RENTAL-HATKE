import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  MapPin,
  Shield,
  Star,
  TrendingDown,
  Users,
} from "lucide-react";
import type { ListingComparison } from "@/lib/data/rentals";
import { formatINR, formatUpdatedAgo } from "@/lib/utils/format";

interface ComparisonCardProps {
  item: ListingComparison;
  units: number;
  nowMs: number;
}

/**
 * Side-by-side price comparison card for a single canonical listing across all providers.
 * Highlights the cheapest total price (inclusive of taxes & fees) and shows price freshness.
 */
export function ComparisonCard({ item, units, nowMs }: ComparisonCardProps) {
  return (
    <article className="card-lift overflow-hidden rounded-xl border border-line bg-white">
      <div className="grid gap-5 p-4 sm:p-5 md:grid-cols-12">
        {/* Listing Summary (Left) */}
        <div className="flex flex-col justify-between gap-4 md:col-span-5">
          <div className="flex gap-4 md:flex-col">
            <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-lg border border-line bg-soft sm:h-28 sm:w-36 md:h-40 md:w-full" style={{ position: "relative" }}>
              <Image
                src={item.photo}
                alt={item.title}
                fill
                unoptimized
                loading="eager" className="object-cover"
              />
              {item.savingsAmount > 0 && (
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-[11px] font-medium text-savings ">
                  <TrendingDown className="h-3 w-3" />
                  Save {formatINR(item.savingsAmount * units)}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-soft px-2 py-0.5 font-semibold text-ink">
                  {item.categoryName}
                </span>
                <span className="inline-flex items-center gap-1 text-ink-soft">
                  <MapPin className="h-3 w-3" />
                  {item.area}
                </span>
              </div>

              <Link
                href={`/listings/${item.slug}`}
                className="block text-base font-semibold text-ink hover:text-brand sm:text-lg"
              >
                {item.title}
              </Link>

              <div className="flex flex-wrap items-center gap-3 text-xs text-ink-soft">
                <span className="inline-flex items-center gap-1 font-semibold text-ink">
                  <Star className="h-3.5 w-3.5 fill-ink text-ink-mute" />
                  {item.ratingAvg.toFixed(1)}
                  <span className="font-normal text-ink-soft">
                    ({item.reviewCount})
                  </span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-ink-mute" />
                  Up to {item.maxGuests}
                </span>
                <span className="inline-flex items-center gap-1 text-ink-soft">
                  <Clock className="h-3.5 w-3.5 text-ink-mute" />
                  {formatUpdatedAgo(item.latestFetchedAt, nowMs)}
                </span>
              </div>
            </div>
          </div>

          <p className="line-clamp-2 text-xs leading-relaxed text-ink-soft">
            {item.description}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {item.amenities.slice(0, 4).map((amenity) => (
              <span
                key={amenity}
                className="rounded-lg bg-soft px-2 py-0.5 text-[11px] font-medium text-ink"
              >
                {amenity}
              </span>
            ))}
          </div>
        </div>

        {/* Side-by-Side Provider Prices (Right) */}
        <div className="flex flex-col justify-between gap-3 md:col-span-7">
          <div className="grid gap-3 sm:grid-cols-2">
            {item.quotes.map((quote, index) => {
              const isCheapest = index === 0;
              const displayTotal = quote.totalPrice * units;

              return (
                <div
                  key={quote.providerListingId}
                  className={`flex flex-col justify-between rounded-lg border p-3.5 transition ${
                    isCheapest
                      ? "border-brand/40 bg-brand/5"
                      : "border-line bg-soft/60"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {quote.providerName}
                        </p>
                        <p className="text-[11px] text-ink-soft">
                          {formatUpdatedAgo(quote.fetchedAt, nowMs)}
                        </p>
                      </div>
                      {isCheapest && (
                        <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-medium text-white">
                          Cheapest
                        </span>
                      )}
                    </div>

                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xl font-semibold text-ink">
                          {formatINR(displayTotal)}
                        </span>
                        <span className="text-xs text-ink-soft">
                          / {units > 1 ? `${units} ${item.unitLabel}s` : item.unitLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-ink-soft">
                        {formatINR(quote.basePrice)} base +{" "}
                        {formatINR(quote.taxesAndFees)} taxes & fees
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-medium text-ink ring-1 ring-line">
                        <Shield className="h-3 w-3 text-ink-soft" />
                        {quote.deposit === 0
                          ? "₹0 deposit"
                          : `${formatINR(quote.deposit)} deposit`}
                      </span>
                      {quote.freeCancellation && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-soft px-2 py-0.5 font-medium text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Free cancel
                        </span>
                      )}
                    </div>
                  </div>

                  <a
                    href={`/api/go?pl=${encodeURIComponent(quote.providerListingId)}`}
                    className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      isCheapest
                        ? "bg-brand text-white hover:bg-ink"
                        : "bg-white text-ink ring-1 ring-line hover:bg-soft"
                    }`}
                  >
                    <span>Book on {quote.providerName}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-line pt-2.5 text-xs">
            <span className="text-ink-soft">
              Comparing {item.quotes.length} verified provider
              {item.quotes.length > 1 ? "s" : ""}
            </span>
            <Link
              href={`/listings/${item.slug}`}
              className="font-semibold text-ink hover:text-brand"
            >
              View full rules & price table →
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
