import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell, AdminSkeleton } from "@/components/admin/AdminShell";
import { VendorsManager } from "@/components/admin/VendorsManager";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin · Vendors", robots: { index: false, follow: false } };

async function Content() {
  await requireAdminPage("/admin/vendors");
  const db = createAdminClient();
  const [{ data: providers }, { data: links }] = await Promise.all([
    db.from("providers").select("*").order("name"),
    db.from("provider_listings").select("provider_id").eq("is_active", true),
  ]);
  const counts = new Map<string, number>();
  for (const l of links ?? []) counts.set(l.provider_id as string, (counts.get(l.provider_id as string) ?? 0) + 1);

  return (
    <AdminShell title="Vendors" subtitle="Local rental shops, stays and gear providers. Add a vendor, then give them prices on any listing.">
      <VendorsManager
        vendors={(providers ?? []).map((p) => ({
          id: p.id as string,
          name: p.name as string,
          websiteUrl: (p.website_url as string) ?? "",
          whatsapp: (p.whatsapp_number as string | null) ?? "",
          notes: (p.notes as string | null) ?? "",
          isActive: Boolean(p.is_active),
          listingCount: counts.get(p.id as string) ?? 0,
        }))}
      />
    </AdminShell>
  );
}

export default function Page() {
  return <Suspense fallback={<AdminSkeleton />}><Content /></Suspense>;
}
