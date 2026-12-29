import { titleTokens } from "@/lib/ingest/normalize";

export interface ExistingListing {
  id: string;
  title: string;
  categorySlug: string;
}

function jaccard(a: string[], b: string[]): number {
  const sa = new Set(a);
  const sb = new Set(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const t of sa) if (sb.has(t)) inter++;
  return inter / (sa.size + sb.size - inter);
}

/**
 * Finds the existing listing (same category) that a new row most likely describes.
 * Exact normalised-title match wins; otherwise the best token-overlap score of 0.6+.
 * Returns null when nothing is close enough, so a new listing gets created instead.
 */
export function findMatch(
  title: string,
  categorySlug: string,
  existing: ExistingListing[],
  threshold = 0.6
): ExistingListing | null {
  const tokens = titleTokens(title);
  const key = tokens.join(" ");
  let best: ExistingListing | null = null;
  let bestScore = 0;

  for (const e of existing) {
    if (e.categorySlug !== categorySlug) continue;
    const eTokens = titleTokens(e.title);
    if (eTokens.join(" ") === key && key !== "") return e;
    const score = jaccard(tokens, eTokens);
    if (score > bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return bestScore >= threshold ? best : null;
}
