import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell, AdminSkeleton } from "@/components/admin/AdminShell";
import { CitiesManager } from "@/components/admin/CitiesManager";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin · Cities", robots: { index: false, follow: false } };

async function Content() {
  await requireAdminPage("/admin/cities");
  const db = createAdminClient();
  const [{ data: cities }, { data: listings }] = await Promise.all([
    db.from("cities").select("id, name, state, is_active").order("name"),
    db.from("listings").select("city_id"),
  ]);
  const counts = new Map<string, number>();
  for (const l of listings ?? []) counts.set(l.city_id as string, (counts.get(l.city_id as string) ?? 0) + 1);

  return (
    <AdminShell title="Cities" subtitle="Cities show in the search dropdown. Hide a city to remove it from the site.">
      <CitiesManager
        cities={(cities ?? []).map((c) => ({
          id: c.id as string,
          name: c.name as string,
          state: c.state as string,
          isActive: Boolean(c.is_active),
          listingCount: counts.get(c.id as string) ?? 0,
        }))}
      />
    </AdminShell>
  );
}

export default function Page() {
  return <Suspense fallback={<AdminSkeleton />}><Content /></Suspense>;
}
