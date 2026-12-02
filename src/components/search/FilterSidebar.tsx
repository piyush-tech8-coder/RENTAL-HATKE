"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";

/**
 * Filter & sort controls synced with URL query parameters on `/search`.
 * Collapsible on mobile viewports, persistent sidebar on desktop.
 */
export function FilterSidebar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);

  const maxPrice = searchParams.get("maxPrice") || "";
  const minRating = searchParams.get("minRating") || "";
  const deposit = searchParams.get("deposit") || "any";
  const freeCancellation = searchParams.get("freeCancellation") === "true";
  const sort = searchParams.get("sort") || "cheapest";

  function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "any" || value === "false") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    router.push(`/search?${params.toString()}`);
  }

  function resetFilters() {
    const params = new URLSearchParams();
    const city = searchParams.get("city");
    const category = searchParams.get("category");
    const q = searchParams.get("q");
    const checkIn = searchParams.get("checkIn");
    const checkOut = searchParams.get("checkOut");
    const guests = searchParams.get("guests");
    if (city) params.set("city", city);
    if (category) params.set("category", category);
    if (q) params.set("q", q);
    if (checkIn) params.set("checkIn", checkIn);
    if (checkOut) params.set("checkOut", checkOut);
    if (guests) params.set("guests", guests);
    router.push(`/search?${params.toString()}`);
  }

  const hasActiveFilters =
    Boolean(maxPrice) ||
    Boolean(minRating) ||
    deposit !== "any" ||
    freeCancellation ||
    sort !== "cheapest";

  const controls = (
    <div className="space-y-5">
      {/* Sort */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
          Sort By
        </label>
        <select
          value={sort}
          onChange={(e) => updateParam("sort", e.target.value)}
          className="h-10 w-full rounded-2xl border border-line bg-soft px-3 text-sm font-medium text-ink outline-none focus:border-brand focus:bg-white"
        >
          <option value="cheapest">Cheapest Total Price</option>
          <option value="savings">Highest Provider Savings</option>
          <option value="rating">Highest Rated</option>
          <option value="updated">Most Recently Updated</option>
        </select>
      </div>

      {/* Max Total Price */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
          Max Total Price
        </label>
        <select
          value={maxPrice}
          onChange={(e) => updateParam("maxPrice", e.target.value || null)}
          className="h-10 w-full rounded-2xl border border-line bg-soft px-3 text-sm font-medium text-ink outline-none focus:border-brand focus:bg-white"
        >
          <option value="">Any price</option>
          <option value="600">Up to ₹600</option>
          <option value="1200">Up to ₹1,200</option>
          <option value="2000">Up to ₹2,000</option>
          <option value="3000">Up to ₹3,000</option>
        </select>
      </div>

      {/* Minimum Rating */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
          Minimum Rating
        </label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Any", value: "" },
            { label: "4.0+", value: "4" },
            { label: "4.5+", value: "4.5" },
          ].map((opt) => {
            const active = minRating === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => updateParam("minRating", opt.value || null)}
                className={`rounded-2xl border px-2.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-brand bg-soft text-ink"
                    : "border-line bg-white text-ink hover:bg-soft"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Security Deposit */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
          Security Deposit
        </label>
        <select
          value={deposit}
          onChange={(e) => updateParam("deposit", e.target.value)}
          className="h-10 w-full rounded-2xl border border-line bg-soft px-3 text-sm font-medium text-ink outline-none focus:border-brand focus:bg-white"
        >
          <option value="any">Any deposit</option>
          <option value="zero">Zero deposit (₹0)</option>
          <option value="up_to_1000">Up to ₹1,000 deposit</option>
        </select>
      </div>

      {/* Free Cancellation */}
      <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-line bg-soft px-3.5 py-2.5">
        <span className="text-sm font-medium text-ink">
          Free cancellation only
        </span>
        <input
          type="checkbox"
          checked={freeCancellation}
          onChange={(e) =>
            updateParam("freeCancellation", e.target.checked ? "true" : null)
          }
          className="h-4 w-4 accent-brand"
        />
      </label>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-soft"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset filters & sort
        </button>
      )}
    </div>
  );

  return (
    <aside className="space-y-3">
      {/* Mobile toggle button */}
      <button
        type="button"
        onClick={() => setMobileOpen((prev) => !prev)}
        className="flex w-full items-center justify-between rounded-2xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink lg:hidden"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-ink" />
          Filters & Sort
        </span>
        <span className="text-xs text-ink">
          {mobileOpen ? "Hide" : hasActiveFilters ? "Active" : "Show"}
        </span>
      </button>

      {/* Mobile collapsible panel */}
      {mobileOpen && (
        <div className="rounded-2xl border border-line bg-white p-4 lg:hidden">
          {controls}
        </div>
      )}

      {/* Desktop persistent sidebar */}
      <div className="hidden rounded-2xl border border-line bg-white p-5 lg:block">
        <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
          <SlidersHorizontal className="h-4 w-4 text-ink" />
          <h2 className="text-sm font-semibold text-ink">Filters & Sort</h2>
        </div>
        {controls}
      </div>
    </aside>
  );
}
