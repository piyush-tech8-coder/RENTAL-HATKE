import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { AdminShell, AdminSkeleton } from "@/components/admin/AdminShell";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin · Listings", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

async function Content({ searchParams }: Props) {
  await requireAdminPage("/admin/listings");
  const raw = await searchParams;
  const q = (Array.isArray(raw.q) ? raw.q[0] : raw.q)?.trim() ?? "";

  const db = createAdminClient();
  let query = db
    .from("listings")
    .select("id, title, area, is_active, photos, cities(name), categories(name)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (q) query = query.ilike("title", `%${q.replace(/[%_]/g, "")}%`);
  const { data: listings } = await query;

  const ids = (listings ?? []).map((l) => l.id as string);
  const { data: links } = ids.length
    ? await db.from("provider_listings").select("listing_id").eq("is_active", true).in("listing_id", ids)
    : { data: [] as { listing_id: string }[] };
  const vendorCount = new Map<string, number>();
  for (const l of links ?? []) vendorCount.set(l.listing_id, (vendorCount.get(l.listing_id) ?? 0) + 1);

  return (
    <AdminShell
      title="Listings"
      subtitle="Bikes, stays and gear. Open one to edit photos and vendor prices."
      actions={
        <Link href="/admin/listings/new" className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-700">
          <Plus className="h-4 w-4" /> New listing
        </Link>
      }
    >
      <form className="max-w-sm">
        <input name="q" defaultValue={q} placeholder="Search by title…" aria-label="Search listings" className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900" />
      </form>
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3">Listing</th><th className="px-4 py-3">City</th><th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Vendors</th><th className="px-4 py-3">Photos</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {(listings ?? []).map((l) => {
              const city = l.cities as unknown as { name: string } | null;
              const cat = l.categories as unknown as { name: string } | null;
              return (
                <tr key={l.id as string} className="border-b border-neutral-100 last:border-0">
                  <td className="px-4 py-3"><p className="font-medium text-neutral-900">{l.title as string}</p><p className="text-xs text-neutral-500">{l.area as string}</p></td>
                  <td className="px-4 py-3 text-neutral-600">{city?.name ?? "-"}</td>
                  <td className="px-4 py-3 text-neutral-600">{cat?.name ?? "-"}</td>
                  <td className="px-4 py-3 text-neutral-600">{vendorCount.get(l.id as string) ?? 0}</td>
                  <td className="px-4 py-3 text-neutral-600">{Array.isArray(l.photos) ? l.photos.length : 0}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${l.is_active ? "bg-[#c8ff3d] text-neutral-900" : "bg-neutral-100 text-neutral-500"}`}>{l.is_active ? "Live" : "Hidden"}</span>
                  </td>
                  <td className="px-4 py-3 text-right"><Link href={`/admin/listings/${l.id as string}`} className="text-xs font-semibold text-neutral-900 underline underline-offset-2">Edit</Link></td>
                </tr>
              );
            })}
            {(listings ?? []).length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-neutral-500">No listings found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}

export default function Page(props: Props) {
  return <Suspense fallback={<AdminSkeleton />}><Content {...props} /></Suspense>;
}
