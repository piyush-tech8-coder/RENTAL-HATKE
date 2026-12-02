/**
 * Safe Supabase environment configuration helpers.
 * Keeps env validation centralized and avoids hard crashes before `.env.local` is populated.
 */

const PLACEHOLDER_FRAGMENTS = [
  "your-project-ref",
  "your-supabase-anon-key",
  "your-supabase-service-role-key",
  "your-service-role-key",
  "replace-with",
];

function isPlaceholderValue(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return PLACEHOLDER_FRAGMENTS.some((frag) => trimmed.includes(frag));
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (isPlaceholderValue(url) || isPlaceholderValue(anonKey)) {
    return false;
  }

  return Boolean(url && (url.startsWith("https://") || url.startsWith("http://")));
}

export function isSupabaseAdminConfigured(): boolean {
  if (!isSupabaseConfigured()) return false;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return !isPlaceholderValue(serviceRoleKey);
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw && (raw.startsWith("https://") || raw.startsWith("http://"))) {
    return raw.replace(/\/+$/, "");
  }
  return "https://rentalhatke.com";
}

export function getSupabasePublicEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
    );
  }

  return { url, anonKey };
}

/**
 * Resolves a public image URL inside the `guide-media` Supabase Storage bucket.
 * Returns null if `photoPath` is empty or Supabase URL is not configured yet.
 */
export function getGuideMediaUrl(photoPath: string | null | undefined): string | null {
  if (!photoPath) return null;
  if (photoPath.startsWith("http://") || photoPath.startsWith("https://") || photoPath.startsWith("/")) {
    return photoPath;
  }
  if (!isSupabaseConfigured()) return null;

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
  const cleanPath = photoPath.replace(/^\/+/, "");
  return `${baseUrl}/storage/v1/object/public/guide-media/${cleanPath}`;
}
