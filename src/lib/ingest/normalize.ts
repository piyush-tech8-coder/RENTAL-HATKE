const STOPWORDS = new Set([
  "the", "a", "an", "and", "in", "at", "of", "for", "on", "by", "with", "to",
  "kolhapur", "rental", "rentals", "rent", "hire", "service", "services", "pvt", "ltd",
]);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");
}

/** Lowercase word tokens without punctuation or filler words, for fuzzy title matching. */
export function titleTokens(title: string): string[] {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 0 && !STOPWORDS.has(t));
}

export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  const n = Number(String(value ?? "").replace(/[,\s₹]/g, ""));
  return Number.isFinite(n) ? n : fallback;
}

export function toBool(value: unknown): boolean {
  return ["true", "1", "yes", "y"].includes(String(value ?? "").trim().toLowerCase());
}

const PROVIDER_NAMES: Record<string, string> = {
  "google-places": "Google Maps",
};

export function providerNameFromSlug(slug: string): string {
  return (
    PROVIDER_NAMES[slug] ??
    slug
      .split("-")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  );
}
