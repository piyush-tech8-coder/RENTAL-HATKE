import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell, AdminSkeleton } from "@/components/admin/AdminShell";
import { ListingEditor } from "@/components/admin/ListingEditor";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin · New listing", robots: { index: false, follow: false } };

async function Content() {
  await requireAdminPage("/admin/listings/new");
  const db = createAdminClient();
  const [{ data: cities }, { data: categories }] = await Promise.all([
    db.from("cities").select("id, name").eq("is_active", true).order("name"),
    db.from("categories").select("id, name").order("sort_order"),
  ]);
  return (
    <AdminShell title="New listing" subtitle="Add a bike, stay or gear item. You can add photos and prices right after saving.">
      <ListingEditor
        listing={null}
        cities={(cities ?? []).map((c) => ({ id: c.id as string, name: c.name as string }))}
        categories={(categories ?? []).map((c) => ({ id: c.id as string, name: c.name as string }))}
        vendors={[]}
        prices={[]}
      />
    </AdminShell>
  );
}

export default function Page() {
  return <Suspense fallback={<AdminSkeleton />}><Content /></Suspense>;
}
