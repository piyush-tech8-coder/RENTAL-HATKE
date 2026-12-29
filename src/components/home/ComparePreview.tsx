/** Static, illustrative price-comparison graphic for the hero. */
const ROWS = [
  { name: "PuneYatra Stays", price: 2184, best: true },
  { name: "StayBazaar", price: 2352, best: false },
  { name: "RoomKart", price: 2410, best: false },
];

export function ComparePreview() {
  const max = Math.max(...ROWS.map((r) => r.price));
  return (
    <figure
      className="rounded-xl border border-line bg-white p-5 sm:p-6"
      aria-label="Example price comparison for a two-night stay"
    >
      <figcaption className="flex items-baseline justify-between text-xs text-ink-soft">
        <span>Example · 2-night stay</span>
        <span className="font-medium text-savings">Save ₹226</span>
      </figcaption>
      <p className="mt-2 text-lg font-semibold text-ink">Lane 7 Boutique Studio</p>
      <ul className="mt-5 space-y-4">
        {ROWS.map((r) => (
          <li key={r.name}>
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span className={r.best ? "font-medium text-ink" : "text-ink-soft"}>{r.name}</span>
              <span className={r.best ? "font-semibold text-brand" : "text-ink-soft"}>
                ₹{r.price.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-soft">
              <div
                className={`h-1.5 rounded-full ${r.best ? "bg-brand" : "bg-ink-mute/60"}`}
                style={{ width: `${(r.price / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-5 border-t border-line pt-4 text-xs text-ink-soft">
        Totals include taxes and fees. Deposits and cancellation rules shown before you book.
      </p>
    </figure>
  );
}
