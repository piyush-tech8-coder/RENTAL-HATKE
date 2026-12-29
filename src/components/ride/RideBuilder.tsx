"use client";

import { useEffect, useState } from "react";
import { rideCost, rideWarning, type Destination } from "@/lib/rides";

export interface RideBike {
  slug: string;
  title: string;
  area: string;
  dayRent: number;
  deposit: number;
  provider: string;
  providerListingId: string;
}

const chip = "rounded-full border px-4 py-2 text-sm font-semibold transition";
const on = "border-neutral-900 bg-neutral-900 text-white";
const off = "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-900";
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

interface Props {
  city: { slug: string; name: string };
  destinations: Destination[];
  bikes: RideBike[];
  initial: { to?: string; people?: number; bike?: string };
}

export function RideBuilder({ city, destinations, bikes, initial }: Props) {
  const [to, setTo] = useState(destinations.find((d) => d.slug === initial.to)?.slug ?? destinations[0].slug);
  const [people, setPeople] = useState(initial.people ?? 2);
  const [picked, setPicked] = useState(initial.bike ?? "");
  const [copied, setCopied] = useState(false);

  const dest = destinations.find((d) => d.slug === to) ?? destinations[0];
  // Suitable bikes first, then cheapest per person.
  const ranked = bikes
    .map((b) => ({ ...b, ...rideCost(b.dayRent, b.title, dest.km, people), warning: rideWarning(b.title, dest.km) }))
    .sort((a, b) => Number(!!a.warning) - Number(!!b.warning) || a.each - b.each);
  const chosen = ranked.find((b) => b.slug === picked) ?? ranked[0];

  const query = new URLSearchParams({ city: city.slug, to, people: String(people), ...(chosen ? { bike: chosen.slug } : {}) }).toString();

  useEffect(() => {
    window.history.replaceState(null, "", `/ride?${query}`);
  }, [query]);

  function planText() {
    return `Squad ride: ${city.name} to ${dest.name} on ${chosen.title}. About ${rupees(chosen.each)} each for ${people}. You in? ${window.location.origin}/ride?${query}`;
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(planText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        {destinations.map((d) => (
          <button key={d.slug} type="button" aria-pressed={d.slug === to} onClick={() => setTo(d.slug)} className={`${chip} ${d.slug === to ? on : off}`}>
            {d.name}
          </button>
        ))}
      </div>

      <label className="block max-w-md text-sm font-medium text-neutral-900">
        Squad size: {people}
        <input type="range" min={1} max={8} value={people} onChange={(e) => setPeople(Number(e.target.value))} className="mt-2 w-full accent-neutral-900" />
      </label>

      {!chosen ? (
        <p className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500">No bikes listed in {city.name} yet.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <ul className="space-y-3">
            {ranked.map((b) => (
              <li key={b.slug}>
                <button type="button" aria-pressed={b.slug === chosen.slug} onClick={() => setPicked(b.slug)} className={`flex w-full items-center justify-between gap-4 rounded-xl border bg-white p-4 text-left ${b.slug === chosen.slug ? "border-neutral-900" : "border-neutral-200"}`}>
                  <span>
                    <span className="block text-base font-semibold text-neutral-900">{b.title}</span>
                    <span className="block text-xs text-neutral-500">{b.area} · {b.provider} · {rupees(b.dayRent)}/day</span>
                    {b.warning && <span className="mt-1 block text-xs font-medium text-amber-700">{b.warning}</span>}
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-lg font-semibold text-neutral-900">{rupees(b.each)}</span>
                    <span className="block text-xs text-neutral-500">each</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <aside className="order-first h-fit rounded-xl bg-neutral-900 p-6 text-white lg:order-none lg:sticky lg:top-24">
            <p className="text-sm text-neutral-300">{city.name} → {dest.name}</p>
            <p className="mt-1 text-sm text-neutral-300">{dest.note} · about {dest.km * 2} km round trip</p>
            <p className="mt-5 text-5xl font-semibold">{rupees(chosen.each)}</p>
            <p className="text-sm text-neutral-300">per person · {rupees(chosen.total)} total · {chosen.bikes} {chosen.bikes === 1 ? "bike" : "bikes"}</p>
            <p className="mt-3 text-xs text-neutral-400">Estimate for one day, rent plus running cost. Refundable deposit of {rupees(chosen.deposit * chosen.bikes)} is extra.</p>
            <div className="mt-5 space-y-2">
              <button type="button" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(planText())}`, "_blank", "noopener")} className="w-full rounded-full bg-[#c8ff3d] py-3 text-sm font-semibold text-neutral-900">Send to your squad</button>
              <button type="button" onClick={copy} className="w-full rounded-full border border-neutral-600 py-3 text-sm font-semibold">{copied ? "Copied" : "Copy plan"}</button>
              <a href={`/api/go?pl=${encodeURIComponent(chosen.providerListingId)}`} target="_blank" rel="noopener noreferrer sponsored" className="block text-center text-sm font-medium text-neutral-300 underline underline-offset-4">Book with {chosen.provider}</a>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
