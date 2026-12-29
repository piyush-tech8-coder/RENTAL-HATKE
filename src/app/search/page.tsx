import { getSelectedCity } from "@/lib/city-server";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AlertCircle, SearchX } from "lucide-react";
import { ComparisonCard } from "@/components/search/ComparisonCard";
import { FilterSidebar } from "@/components/search/FilterSidebar";
import { SearchBar } from "@/components/search/SearchBar";
import { searchComparisons, type SortOption } from "@/lib/data/rentals";
import { calculateUnits } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Compare Rentals Across India",
  description:
    "Side-by-side total price comparison for hotels, homestays, bikes, scooters, and camping gear.",
};

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getSingleParam(
  params: Record<string, string | string[] | undefined>,
  key: string
): string | undefined {
  const val = params[key];
  return Array.isArray(val) ? val[0] : val;
}

async function SearchResultsContent({ searchParams }: SearchPageProps) {
  await connection();
  const raw = await searchParams;

  const city = getSingleParam(raw, "city") || (await getSelectedCity()).slug;
  const category = getSingleParam(raw, "category") || "all";
  const q = getSingleParam(raw, "q") || "";
  const checkIn = getSingleParam(raw, "checkIn") || "";
  const checkOut = getSingleParam(raw, "checkOut") || "";
  const guestsStr = getSingleParam(raw, "guests");
  const maxPriceStr = getSingleParam(raw, "maxPrice");
  const minRatingStr = getSingleParam(raw, "minRating");
  const depositParam = getSingleParam(raw, "deposit");
  const freeCancellation = getSingleParam(raw, "freeCancellation") === "true";
  const sortParam = getSingleParam(raw, "sort") as SortOption | undefined;

  const guests = guestsStr ? Number(guestsStr) : undefined;
  const maxPrice = maxPriceStr ? Number(maxPriceStr) : undefined;
  const minRating = minRatingStr ? Number(minRatingStr) : undefined;
  const depositFilter =
    depositParam === "zero" || depositParam === "up_to_1000"
      ? depositParam
      : "any";

  const units = calculateUnits(checkIn, checkOut);

  const { items, cities, categories, dataSource, generatedAtMs } = await searchComparisons({
    city,
    category,
    q,
    guests: Number.isFinite(guests) ? guests : undefined,
    checkIn,
    checkOut,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    minRating: Number.isFinite(minRating) ? minRating : undefined,
    depositFilter,
    freeCancellation,
    sort: sortParam ?? "cheapest",
  });
  const nowMs = generatedAtMs;

  const activeCategoryName =
    category !== "all"
      ? categories.find((c) => c.slug === category)?.name ?? "Rentals"
      : "All Rentals";
  const activeCityName =
    city !== "all"
      ? cities.find((c) => c.slug === city)?.name ?? "India"
      : "India";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Sticky/Compact Search Bar */}
      <SearchBar
        key={city}
        cities={cities}
        categories={categories}
        initialValues={{
          city,
          category,
          q,
          checkIn,
          checkOut,
          guests: guestsStr ?? "2",
        }}
      />

      {/* Offline Preview Notice when Supabase keys/SQL aren't connected yet */}
      {dataSource === "preview" && (
        <div className="flex items-start gap-2.5 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-xs text-neutral-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-600" />
          <p>
            <strong>Offline preview mode:</strong> Showing built-in sample data
            matching the Phase 2 seed. Connect Supabase in <code>.env.local</code> and
            run the Phase 2 SQL migrations anytime to switch to live database rows.
          </p>
        </div>
      )}

      {/* Results Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900 sm:text-2xl">
            {activeCategoryName} in {activeCityName}
          </h1>
          <p className="text-sm text-neutral-600">
            Found <strong>{items.length}</strong> listing{items.length === 1 ? "" : "s"}
            {units > 1 ? ` · Calculated for ${units} days/nights` : ""}
            {q ? ` · Matching "${q}"` : ""}
          </p>
        </div>
      </div>

      {/* Filters + Results Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <FilterSidebar />
        </div>

        <div className="space-y-4 lg:col-span-9">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
              <SearchX className="mb-3 h-10 w-10 text-neutral-400" />
              <h2 className="text-base font-semibold text-neutral-900">
                No rentals match those filters
              </h2>
              <p className="mt-1 max-w-sm text-sm text-neutral-600">
                Try increasing your max total price, allowing refundable deposits, or
                clearing your search keyword.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <ComparisonCard
                key={item.id}
                item={item}
                units={units}
                nowMs={nowMs}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function SearchSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="h-32 animate-pulse rounded-lg bg-neutral-200/70" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-80 animate-pulse rounded-lg bg-neutral-200/70 lg:col-span-3" />
        <div className="space-y-4 lg:col-span-9">
          <div className="h-56 animate-pulse rounded-lg bg-neutral-200/70" />
          <div className="h-56 animate-pulse rounded-lg bg-neutral-200/70" />
        </div>
      </div>
    </div>
  );
}

export default function SearchPage(props: SearchPageProps) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchResultsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
