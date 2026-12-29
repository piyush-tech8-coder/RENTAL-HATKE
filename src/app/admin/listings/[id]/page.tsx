import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell, AdminSkeleton } from "@/components/admin/AdminShell";
import { ListingEditor, type EditorPrice } from "@/components/admin/ListingEditor";
import { isUuid } from "@/lib/admin/validate";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin · Edit listing", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

async function Content({ params }: Props) {
  const { id } = await params;
  await requireAdminPage(`/admin/listings/${id}`);
  if (!isUuid(id)) notFound();

  const db = createAdminClient();
  const { data: listing } = await db.from("listings").select("*").eq("id", id).maybeSingle();
  if (!listing) notFound();

  const [{ data: cities }, { data: categories }, { data: vendors }, { data: links }] = await Promise.all([
    db.from("cities").select("id, name").order("name"),
    db.from("categories").select("id, name").order("sort_order"),
    db.from("providers").select("id, name").eq("is_active", true).order("name"),
    db.from("provider_listings").select("id, provider_id, affiliate_url, providers(name)").eq("listing_id", id).eq("is_active", true),
  ]);

  const linkIds = (links ?? []).map((l) => l.id as string);
  const { data: snaps } = linkIds.length
    ? await db.from("price_snapshots").select("*").in("provider_listing_id", linkIds).order("fetched_at", { ascending: false })
    : { data: [] as Record<string, unknown>[] };
  const latest = new Map<string, Record<string, unknown>>();
  for (const s of snaps ?? []) if (!latest.has(s.provider_listing_id as string)) latest.set(s.provider_listing_id as string, s);

  const prices: EditorPrice[] = (links ?? []).flatMap((l) => {
    const s = latest.get(l.id as string);
    if (!s) return [];
    const prov = l.providers as unknown as { name: string } | null;
    return [{
      providerListingId: l.id as string,
      providerId: l.provider_id as string,
      vendorName: prov?.name ?? "Vendor",
      bookingUrl: l.affiliate_url as string,
      basePrice: Number(s.base_price),
      taxesAndFees: Number(s.taxes_and_fees),
      deposit: Number(s.deposit),
      freeCancellation: Boolean(s.free_cancellation),
      cancellationPolicy: s.cancellation_policy as string,
    }];
  });

  return (
    <AdminShell title={listing.title as string} subtitle="Edit details, photos and vendor prices.">
      <ListingEditor
        key={`${listing.id as string}-${(listing.photos as string[]).length}-${prices.length}`}
        listing={{
          id: listing.id as string,
          slug: listing.slug as string,
          cityId: listing.city_id as string,
          categoryId: listing.category_id as string,
          title: listing.title as string,
          area: listing.area as string,
          description: listing.description as string,
          amenities: ((listing.amenities as string[]) ?? []).join(", "),
          maxGuests: Number(listing.max_guests),
          isActive: Boolean(listing.is_active),
          photos: (listing.photos as string[]) ?? [],
        }}
        cities={(cities ?? []).map((c) => ({ id: c.id as string, name: c.name as string }))}
        categories={(categories ?? []).map((c) => ({ id: c.id as string, name: c.name as string }))}
        vendors={(vendors ?? []).map((v) => ({ id: v.id as string, name: v.name as string }))}
        prices={prices}
      />
    </AdminShell>
  );
}

export default function Page(props: Props) {
  return <Suspense fallback={<AdminSkeleton />}><Content {...props} /></Suspense>;
}
