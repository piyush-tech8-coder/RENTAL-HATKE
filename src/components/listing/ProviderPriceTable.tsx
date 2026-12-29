import { ArrowUpRight, CheckCircle2, Clock, MessageCircle, Shield } from "lucide-react";
import type { ProviderQuote } from "@/lib/data/listing";
import { formatINR, formatUpdatedAgo } from "@/lib/utils/format";

interface ProviderPriceTableProps {
  quotes: ProviderQuote[];
  unitLabel: string;
  nowMs: number;
  /** Used to prefill the WhatsApp enquiry message. */
  listingTitle?: string;
}

function WhatsAppLink({ q, listingTitle, unitLabel, full = false }: { q: ProviderQuote; listingTitle?: string; unitLabel: string; full?: boolean }) {
  if (!q.whatsappNumber) return null;
  const text = `Hi ${q.providerName}, I found ${listingTitle ?? "your listing"} on Rental Hatke at ${formatINR(q.totalPrice)}/${unitLabel}. Is it available?`;
  return (
    <a
      href={`https://wa.me/${q.whatsappNumber}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-neutral-900 transition hover:border-neutral-900 ${full ? "w-full" : ""}`}
    >
      <MessageCircle className="h-3.5 w-3.5" />
      <span>WhatsApp</span>
    </a>
  );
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
  listingTitle,
}: ProviderPriceTableProps) {
  if (!quotes || quotes.length === 0) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-6 text-sm text-neutral-500">
        No active provider quotes available for this listing right now.
      </div>
    );
  }

  const cheapestTotal = Math.min(...quotes.map((q) => q.totalPrice));
  const highestTotal = Math.max(...quotes.map((q) => q.totalPrice));

  return (
    <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-neutral-200 text-sm">
          <thead className="bg-neutral-50 text-xs font-semibold text-neutral-600">
            <tr>
              <th className="px-5 py-3.5 text-left">Provider</th>
              <th className="px-5 py-3.5 text-right">Base + Taxes</th>
              <th className="px-5 py-3.5 text-right">Total Price</th>
              <th className="px-5 py-3.5 text-right">Deposit</th>
              <th className="px-5 py-3.5 text-left">Cancellation</th>
              <th className="px-5 py-3.5 text-right">Book</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {quotes.map((q) => {
              const isCheapest = q.totalPrice === cheapestTotal;
              const diffFromHighest = highestTotal - q.totalPrice;

              return (
                <tr
                  key={q.providerListingId}
                  className={isCheapest ? "bg-neutral-100" : "bg-white"}
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-neutral-900">
                        {q.providerName}
                      </span>
                      {isCheapest && (
                        <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Cheapest
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-neutral-500">
                      <Clock className="h-3 w-3" />
                      {formatUpdatedAgo(q.fetchedAt, nowMs)}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-right text-xs text-neutral-600">
                    <div>{formatINR(q.basePrice)} base</div>
                    <div>+ {formatINR(q.taxesAndFees)} taxes/fees</div>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <div
                      className={`text-lg font-semibold ${
                        isCheapest ? "text-emerald-700" : "text-neutral-900"
                      }`}
                    >
                      {formatINR(q.totalPrice)}
                      <span className="text-xs font-normal text-neutral-500">
                        /{unitLabel}
                      </span>
                    </div>
                    {isCheapest && diffFromHighest > 0 && (
                      <div className="text-[11px] font-semibold text-emerald-700">
                        Save {formatINR(diffFromHighest)}
                      </div>
                    )}
                  </td>

                  <td className="px-5 py-4 text-right font-medium text-neutral-700">
                    {q.deposit === 0 ? "₹0" : formatINR(q.deposit)}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-start gap-1.5 text-xs text-neutral-700">
                      {q.freeCancellation && (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      )}
                      <span>{q.cancellationPolicy}</span>
                    </div>
                  </td>

                  <td className="space-y-2 px-5 py-4 text-right">
                    <a
                      href={`/api/go?pl=${encodeURIComponent(q.providerListingId)}`}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                        isCheapest
                          ? "bg-neutral-900 text-white hover:bg-neutral-700"
                          : "bg-neutral-900 text-white hover:bg-neutral-800"
                      }`}
                    >
                      <span>Book on {q.providerName}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    <div>
                      <WhatsAppLink q={q} listingTitle={listingTitle} unitLabel={unitLabel} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="divide-y divide-neutral-100 md:hidden">
        {quotes.map((q) => {
          const isCheapest = q.totalPrice === cheapestTotal;
          return (
            <div
              key={q.providerListingId}
              className={`space-y-3 p-4 ${isCheapest ? "bg-neutral-100" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-neutral-900">
                      {q.providerName}
                    </span>
                    {isCheapest && (
                      <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                        Cheapest
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {formatUpdatedAgo(q.fetchedAt, nowMs)}
                  </p>
                </div>
                <div className="text-right">
                  <div
                    className={`text-lg font-semibold ${
                      isCheapest ? "text-emerald-700" : "text-neutral-900"
                    }`}
                  >
                    {formatINR(q.totalPrice)}
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    incl. {formatINR(q.taxesAndFees)} taxes
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1 rounded-md bg-neutral-100 px-2 py-0.5">
                  <Shield className="h-3 w-3" />
                  {q.deposit === 0
                    ? "₹0 deposit"
                    : `${formatINR(q.deposit)} deposit`}
                </span>
                <span className="rounded-md bg-neutral-100 px-2 py-0.5">
                  {q.cancellationPolicy}
                </span>
              </div>

              <a
                href={`/api/go?pl=${encodeURIComponent(q.providerListingId)}`}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                  isCheapest
                    ? "bg-neutral-900 text-white hover:bg-neutral-700"
                    : "bg-neutral-900 text-white hover:bg-neutral-800"
                }`}
              >
                <span>Book on {q.providerName}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <WhatsAppLink q={q} listingTitle={listingTitle} unitLabel={unitLabel} full />
            </div>
          );
        })}
      </div>
    </div>
  );
}
