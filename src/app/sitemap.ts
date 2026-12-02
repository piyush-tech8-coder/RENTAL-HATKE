import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { MetadataRoute } from "next";
import { FALLBACK_PLACES } from "@/lib/data/guide-fallback";
import { FALLBACK_LISTINGS } from "@/lib/data/pune-fallback";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/config";

async function getDynamicSlugs(): Promise<{
  listingSlugs: string[];
  placeSlugs: string[];
}> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          global: {
            fetch: (input, init) =>
              fetch(input, { ...init, signal: AbortSignal.timeout(2500) }),
          },
        }
      );

      const [listingsRes, placesRes] = await Promise.all([
        supabase.from("listings").select("slug").eq("is_active", true),
        supabase.from("places").select("slug"),
      ]);

      const listingSlugs = (listingsRes.data ?? [])
        .map((row) => row.slug as string)
        .filter(Boolean);
      const placeSlugs = (placesRes.data ?? [])
        .map((row) => row.slug as string)
        .filter(Boolean);

      if (listingSlugs.length > 0 || placeSlugs.length > 0) {
        return {
          listingSlugs:
            listingSlugs.length > 0
              ? listingSlugs
              : FALLBACK_LISTINGS.map((l) => l.slug),
          placeSlugs:
            placeSlugs.length > 0
              ? placeSlugs
              : FALLBACK_PLACES.map((p) => p.slug),
        };
      }
    } catch {
      // Fall back to static Pune slugs when offline or during static builds
    }
  }

  return {
    listingSlugs: FALLBACK_LISTINGS.map((l) => l.slug),
    placeSlugs: FALLBACK_PLACES.map((p) => p.slug),
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const lastModified = new Date();
  const { listingSlugs, placeSlugs } = await getDynamicSlugs();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/search`, lastModified, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/guide`, lastModified, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/guide/shops`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/discounts`, lastModified, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/discounts/verify`, lastModified, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/about`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/disclosure`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/contact`, lastModified, changeFrequency: "monthly", priority: 0.6 },
  ];

  const listingRoutes: MetadataRoute.Sitemap = listingSlugs.map((slug) => ({
    url: `${baseUrl}/listings/${slug}`,
    lastModified,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const placeRoutes: MetadataRoute.Sitemap = placeSlugs.map((slug) => ({
    url: `${baseUrl}/guide/${slug}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  return [...staticRoutes, ...listingRoutes, ...placeRoutes];
}
