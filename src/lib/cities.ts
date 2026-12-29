/** Cities shown to visitors. To launch a new city: add it here, then add its places and listings. */
export const LIVE_CITIES = [
  { slug: "kolhapur", name: "Kolhapur" },
  { slug: "pune", name: "Pune" },
] as const;

export const DEFAULT_CITY = LIVE_CITIES[0];
export const CITY_COOKIE = "rh_city";

export function resolveCity(slug?: string | null) {
  return LIVE_CITIES.find((c) => c.slug === slug) ?? DEFAULT_CITY;
}
