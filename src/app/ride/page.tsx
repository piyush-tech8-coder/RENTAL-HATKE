import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { RideBuilder, type RideBike } from "@/components/ride/RideBuilder";
import { resolveCity } from "@/lib/cities";
import { getSelectedCity } from "@/lib/city-server";
import { searchComparisons } from "@/lib/data/rentals";
import { DESTINATIONS } from "@/lib/rides";

export const metadata: Metadata = {
  title: "Plan a squad ride",
  description: "Pick a destination, see which bikes fit, split the cost and send the plan to your friends.",
};

type Params = Promise<Record<string, string | string[] | undefined>>;

async function Ride({ searchParams }: { searchParams: Params }) {
  await connection();
  const raw = await searchParams;
  const get = (k: string) => (Array.isArray(raw[k]) ? raw[k][0] : raw[k]) as string | undefined;
  // A shared link carries its own city so friends see the same plan.
  const city = get("city") ? resolveCity(get("city")) : await getSelectedCity();
  const { items } = await searchComparisons({ city: city.slug, category: "bikes-scooters" });

  const bikes: RideBike[] = items.flatMap((item) => {
    const best = [...item.quotes].sort((a, b) => a.totalPrice - b.totalPrice)[0];
    return best
      ? [{ slug: item.slug, title: item.title, area: item.area, dayRent: best.totalPrice, deposit: best.deposit, provider: best.providerName, providerListingId: best.providerListingId }]
      : [];
  });
  const people = Math.min(8, Math.max(1, Number(get("people")) || 2));
  const destinations = DESTINATIONS[city.slug] ?? [];

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="text-sm font-medium text-neutral-500">{city.name}</p>
        <h1 className="text-4xl font-semibold tracking-tight text-neutral-900 sm:text-5xl">Where’s the squad going?</h1>
      </div>
      {destinations.length > 0 ? (
        <RideBuilder key={city.slug} city={{ slug: city.slug, name: city.name }} destinations={destinations} bikes={bikes} initial={{ to: get("to"), people, bike: get("bike") }} />
      ) : (
        <p className="text-sm text-neutral-500">Ride ideas for {city.name} are coming soon.</p>
      )}
    </div>
  );
}

export default function RidePage({ searchParams }: { searchParams: Params }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-neutral-100" />}>
        <Ride searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
