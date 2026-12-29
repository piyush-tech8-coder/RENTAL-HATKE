import { ArrowUpRight, CheckCircle2 } from "lucide-react";

const SAMPLE = [
  { name: "Provider A", total: 1176, note: "Free cancellation", best: true },
  { name: "Provider B", total: 1313, note: "₹3,000 deposit", best: false },
  { name: "Provider C", total: 1239, note: "Non-refundable", best: false },
];

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Minimal, static illustration of a price comparison (clearly labelled as a sample). */
export function HeroPriceCard() {
  const max = Math.max(...SAMPLE.map((s) => s.total));
  const min = Math.min(...SAMPLE.map((s) => s.total));

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
              Sample comparison
            </p>
            <p className="mt-1 text-lg font-semibold tracking-tight text-neutral-900">
              Royal Enfield Classic 350
            </p>
            <p className="text-sm text-neutral-500">1 day · all-in price</p>
          </div>
          <span className="rounded-full bg-[#c8ff3d] px-2.5 py-1 text-xs font-bold text-neutral-900">
            Save {inr(max - min)}
          </span>
        </div>

        <ul className="mt-5 space-y-3">
          {SAMPLE.map((s) => (
            <li
              key={s.name}
              className={`rounded-2xl border p-3.5 ${
                s.best ? "border-neutral-900 bg-neutral-50" : "border-neutral-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-neutral-800">{s.name}</span>
                <span className="text-lg font-semibold text-neutral-900">{inr(s.total)}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className={`h-full rounded-full ${s.best ? "bg-neutral-900" : "bg-neutral-300"}`}
                  style={{ width: `${Math.round((s.total / max) * 100)}%` }}
                />
              </div>
              <p className="mt-2 flex items-center gap-1 text-xs text-neutral-500">
                <CheckCircle2 className="h-3 w-3 text-neutral-400" />
                {s.note}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex items-center justify-between rounded-2xl bg-neutral-900 px-4 py-3 text-sm font-semibold text-white">
          <span>Book the cheapest</span>
          <ArrowUpRight className="h-4 w-4" />
        </div>
        <p className="mt-3 text-center text-[11px] text-neutral-400">
          Illustrative sample. Real prices appear when you search.
        </p>
      </div>
    </div>
  );
}
