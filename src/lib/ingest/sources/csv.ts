import { toBool, toNumber } from "@/lib/ingest/normalize";
import type { RawListing } from "@/lib/ingest/types";

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);

  const [header, ...body] = rows;
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

const CATEGORIES = new Set(["hotels-homestays", "bikes-scooters", "camping-gear"]);

/**
 * Converts CSV text into RawListing rows. Use it for prices you are allowed to use:
 * your own host/partner exports, affiliate-programme reports, or manually collected quotes.
 * Required columns: title, category, url, base_price. See data/kolhapur-sample.csv.
 * Optional: area, description, external_id, taxes_and_fees, deposit, free_cancellation,
 * cancellation_policy, rating, reviews, latitude, longitude.
 */
export function csvToListings(
  text: string,
  source: string
): { rows: RawListing[]; errors: string[] } {
  const errors: string[] = [];
  const rows: RawListing[] = [];

  parseCsv(text).forEach((r, i) => {
    const line = i + 2; // header is line 1
    const base = toNumber(r.base_price);
    if (!r.title) return errors.push(`Row ${line}: missing "title"`);
    if (!CATEGORIES.has(r.category)) {
      return errors.push(`Row ${line}: category must be hotels-homestays, bikes-scooters or camping-gear`);
    }
    if (!/^https?:\/\//.test(r.url ?? "")) {
      return errors.push(`Row ${line}: "url" must start with http:// or https://`);
    }
    if (base <= 0) return errors.push(`Row ${line}: "base_price" must be greater than 0`);

    const lat = toNumber(r.latitude, NaN);
    const lng = toNumber(r.longitude, NaN);
    rows.push({
      source,
      externalId: r.external_id || `${source}-${i + 1}`,
      title: r.title,
      area: r.area || undefined,
      categorySlug: r.category as RawListing["categorySlug"],
      description: r.description || undefined,
      url: r.url,
      latitude: Number.isFinite(lat) ? lat : undefined,
      longitude: Number.isFinite(lng) ? lng : undefined,
      ratingAvg: r.rating ? toNumber(r.rating) : undefined,
      reviewCount: r.reviews ? toNumber(r.reviews) : undefined,
      price: {
        base,
        taxes: toNumber(r.taxes_and_fees),
        deposit: toNumber(r.deposit),
        freeCancellation: toBool(r.free_cancellation),
        cancellationPolicy: r.cancellation_policy || undefined,
      },
    });
  });

  return { rows, errors };
}
