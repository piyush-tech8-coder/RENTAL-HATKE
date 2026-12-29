"use client";

import { useState } from "react";

export interface RideStop {
  name: string;
  km: number; // approximate one-way distance from the city centre
}

const field = "mt-1 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900";

/** Estimates rent + fuel for a day trip, split between friends. */
export function RidePlanner({ stops }: { stops: RideStop[] }) {
  const [stop, setStop] = useState(() => Math.max(0, stops.findIndex((s) => s.km >= 15)));
  const [people, setPeople] = useState(2);
  const [rent, setRent] = useState(450);
  const [mileage, setMileage] = useState(45);
  const [petrol, setPetrol] = useState(105);

  const bikes = Math.ceil(people / 2);
  const km = stops[stop].km * 2;
  const fuel = mileage > 0 ? (km / mileage) * petrol * bikes : 0;
  const total = Math.round(rent * bikes + fuel);

  const numbers = [
    ["Rent per bike / day (₹)", rent, setRent],
    ["Mileage (km/l)", mileage, setMileage],
    ["Petrol (₹/l)", petrol, setPetrol],
  ] as const;

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-6">
      <h2 className="text-xl font-semibold text-neutral-900">Plan a ride with friends</h2>
      <p className="mt-1 text-sm text-neutral-500">A rough estimate. Distances are approximate; edit the numbers to match your bike.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-5">
        <label className="text-xs text-neutral-500 sm:col-span-2">
          Where to
          <select value={stop} onChange={(e) => setStop(Number(e.target.value))} className={field}>
            {stops.map((s, i) => (
              <option key={s.name} value={i}>{s.name} (~{s.km} km)</option>
            ))}
          </select>
        </label>
        {numbers.map(([label, value, set]) => (
          <label key={label} className="text-xs text-neutral-500">
            {label}
            <input type="number" min={0} value={value} onChange={(e) => set(Math.max(0, Number(e.target.value)))} className={field} />
          </label>
        ))}
      </div>
      <label className="mt-4 block text-xs text-neutral-500">
        Riders: {people} ({bikes} {bikes === 1 ? "bike" : "bikes"})
        <input type="range" min={1} max={8} value={people} onChange={(e) => setPeople(Number(e.target.value))} className="mt-2 w-full accent-neutral-900" />
      </label>
      <p className="mt-4 border-t border-neutral-200 pt-4 text-sm text-neutral-500">
        About <span className="text-2xl font-semibold text-neutral-900">₹{Math.round(total / people).toLocaleString("en-IN")}</span> each · ₹{total.toLocaleString("en-IN")} total for {km} km round trip
      </p>
    </section>
  );
}
