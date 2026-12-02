import { ArrowUpRight, CheckCircle2, Clock, Shield } from "lucide-react";
import type { ProviderQuote } from "@/lib/data/listing";
import { formatINR, formatUpdatedAgo } from "@/lib/utils/format";

interface ProviderPriceTableProps {
  quotes: ProviderQuote[];
  unitLabel: string;
  nowMs: number;
}

/**
 * Side-by-side comparison table of every provider's total price (incl. taxes & fees),
 * refundable deposit, cancellation policy, freshness, and affiliate `/api/go` CTA.
 * Uses standard `<a>` tags for `/api/go` so Next.js Link prefetching never fires fake clicks.
 */
export default function ProviderPriceTable({
  quotes,
  unitLabel,
  nowMs,
}: ProviderPriceTableProps) {
  if (!quotes || quotes.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white p-6 text-sm text-ink-soft">
        No active provider quotes available for this listing right now.
      </div>
    );
  }

  const cheapestTotal = Math.min(...quotes.map((q) => q.totalPrice));
  const highestTotal = Math.max(...quotes.map((q) => q.totalPrice));

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-line text-sm">
          <thead className="bg-soft text-xs font-semibold text-ink-soft">
            <tr>
              <th className="px-5 py-3.5 text-left">Provider</th>
              <th className="px-5 py-3.5 text-right">Base + Taxes</th>
              <th className="px-5 py-3.5 text-right">Total Price</th>
              <th className="px-5 py-3.5 text-right">Deposit</th>
              <th className="px-5 py-3.5 text-left">Cancellation</th>
              <th className="px-5 py-3.5 text-right">Book</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {quotes.map((q) => {
              const isCheapest = q.totalPrice === cheapestTotal;
              const diffFromHighest = highestTotal - q.totalPrice;

              return (
                <tr
                  key={q.providerListingId}
                  className={isCheapest ? "bg-soft" : "bg-white"}
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">
                        {q.providerName}
                      </span>
                      {isCheapest && (
                        <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-white">
                          Cheapest
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-soft">
                      <Clock className="h-3 w-3" />
                      {formatUpdatedAgo(q.fetchedAt, nowMs)}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-right text-xs text-ink-soft">
                    <div>{formatINR(q.basePrice)} base</div>
                    <div>+ {formatINR(q.taxesAndFees)} taxes/fees</div>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <div
                      className={`text-lg font-semibold ${
                        isCheapest ? "text-emerald-700" : "text-ink"
                      }`}
                    >
                      {formatINR(q.totalPrice)}
                      <span className="text-xs font-normal text-ink-soft">
                        /{unitLabel}
                      </span>
                    </div>
                    {isCheapest && diffFromHighest > 0 && (
                      <div className="text-[11px] font-semibold text-emerald-700">
                        Save {formatINR(diffFromHighest)}
                      </div>
                    )}
                  </td>

                  <td className="px-5 py-4 text-right font-medium text-ink">
                    {q.deposit === 0 ? "₹0" : formatINR(q.deposit)}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-start gap-1.5 text-xs text-ink">
                      {q.freeCancellation && (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      )}
                      <span>{q.cancellationPolicy}</span>
                    </div>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <a
                      href={`/api/go?pl=${encodeURIComponent(q.providerListingId)}`}
                      className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold transition ${
                        isCheapest
                          ? "bg-brand text-white hover:bg-ink"
                          : "bg-brand text-white hover:bg-ink"
                      }`}
                    >
                      <span>Book on {q.providerName}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="divide-y divide-line md:hidden">
        {quotes.map((q) => {
          const isCheapest = q.totalPrice === cheapestTotal;
          return (
            <div
              key={q.providerListingId}
              className={`space-y-3 p-4 ${isCheapest ? "bg-soft" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink">
                      {q.providerName}
                    </span>
                    {isCheapest && (
                      <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-white">
                        Cheapest
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {formatUpdatedAgo(q.fetchedAt, nowMs)}
                  </p>
                </div>
                <div className="text-right">
                  <div
                    className={`text-lg font-semibold ${
                      isCheapest ? "text-emerald-700" : "text-ink"
                    }`}
                  >
                    {formatINR(q.totalPrice)}
                  </div>
                  <p className="text-[11px] text-ink-soft">
                    incl. {formatINR(q.taxesAndFees)} taxes
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-ink-soft">
                <span className="inline-flex items-center gap-1 rounded-xl bg-soft px-2 py-0.5">
                  <Shield className="h-3 w-3" />
                  {q.deposit === 0
                    ? "₹0 deposit"
                    : `${formatINR(q.deposit)} deposit`}
                </span>
                <span className="rounded-xl bg-soft px-2 py-0.5">
                  {q.cancellationPolicy}
                </span>
              </div>

              <a
                href={`/api/go?pl=${encodeURIComponent(q.providerListingId)}`}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-semibold transition ${
                  isCheapest
                    ? "bg-brand text-white hover:bg-ink"
                    : "bg-brand text-white hover:bg-ink"
                }`}
              >
                <span>Book on {q.providerName}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}
