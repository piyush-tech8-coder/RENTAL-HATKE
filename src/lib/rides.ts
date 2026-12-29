/** Popular day rides per city. Distances are approximate one-way road km: verify before launch. */
export interface Destination {
  slug: string;
  name: string;
  km: number;
  note: string;
}

export const DESTINATIONS: Record<string, Destination[]> = {
  kolhapur: [
    { slug: "panhala", name: "Panhala Fort", km: 20, note: "Hill fort, half-day ride" },
    { slug: "jyotiba", name: "Jyotiba", km: 18, note: "Hilltop temple" },
    { slug: "kaneri", name: "Kaneri Math", km: 13, note: "Village-life museum" },
    { slug: "radhanagari", name: "Radhanagari", km: 55, note: "Backwaters and forest" },
    { slug: "amba-ghat", name: "Amba Ghat", km: 70, note: "Long ghat ride" },
  ],
  pune: [
    { slug: "sinhagad", name: "Sinhagad", km: 35, note: "Fort climb" },
    { slug: "mulshi", name: "Mulshi", km: 40, note: "Lake road" },
    { slug: "lonavala", name: "Lonavala", km: 65, note: "Hill station" },
  ],
};

const PETROL_PER_LITRE = 105;

/** Rough running profile guessed from the model name. */
export function bikeProfile(title: string) {
  if (/electric|ola|ather/i.test(title)) return { kind: "electric" as const, costPerKm: 0.3 };
  if (/activa|jupiter|access|dio/i.test(title)) return { kind: "scooter" as const, costPerKm: PETROL_PER_LITRE / 45 };
  if (/enfield|himalayan|classic/i.test(title)) return { kind: "motorcycle" as const, costPerKm: PETROL_PER_LITRE / 30 };
  return { kind: "motorcycle" as const, costPerKm: PETROL_PER_LITRE / 45 };
}

export function rideWarning(title: string, oneWayKm: number): string | null {
  const { kind } = bikeProfile(title);
  if (kind === "electric" && oneWayKm * 2 > 80) return "Check battery range first";
  if (kind === "scooter" && oneWayKm >= 40) return "Better for shorter rides";
  return null;
}

export function rideCost(dayRent: number, title: string, oneWayKm: number, people: number) {
  const bikes = Math.ceil(people / 2);
  const total = Math.round(bikes * (dayRent + oneWayKm * 2 * bikeProfile(title).costPerKm));
  return { bikes, total, each: Math.ceil(total / people) };
}
