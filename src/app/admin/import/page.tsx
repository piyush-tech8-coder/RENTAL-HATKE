import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell, AdminSkeleton } from "@/components/admin/AdminShell";
import { ImportTool } from "@/components/admin/ImportTool";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin · Import CSV", robots: { index: false, follow: false } };

async function Content() {
  await requireAdminPage("/admin/import");
  const { data: cities } = await createAdminClient().from("cities").select("slug, name").eq("is_active", true).order("name");
  return (
    <AdminShell title="Import CSV" subtitle="Got a vendor's price list in a spreadsheet? Upload it here, preview, then import.">
      <ImportTool cities={(cities ?? []).map((c) => ({ slug: c.slug as string, name: c.name as string }))} />
    </AdminShell>
  );
}

export default function Page() {
  return <Suspense fallback={<AdminSkeleton />}><Content /></Suspense>;
}
