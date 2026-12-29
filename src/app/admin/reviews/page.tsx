import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell, AdminSkeleton } from "@/components/admin/AdminShell";
import { ReviewModeration } from "@/components/admin/ReviewModeration";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin · Reviews", robots: { index: false, follow: false } };

async function Content() {
  await requireAdminPage("/admin/reviews");
  const { data, error } = await createAdminClient()
    .from("reviews")
    .select("id, author_name, rating, comment, photos, created_at, listings(title, slug)")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(100);

  return (
    <AdminShell title="Reviews" subtitle="New reviews and photos wait here until you approve them.">
      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Could not load reviews. Run <code>supabase/migrations/005_admin_platform_and_reviews.sql</code> first.
        </div>
      ) : (
        <ReviewModeration
          reviews={(data ?? []).map((r) => {
            const l = r.listings as unknown as { title: string; slug: string } | null;
            return {
              id: r.id as string,
              listingTitle: l?.title ?? "Listing",
              listingSlug: l?.slug ?? "",
              authorName: r.author_name as string,
              rating: Number(r.rating),
              comment: r.comment as string,
              photos: (r.photos as string[]) ?? [],
              createdAt: r.created_at as string,
            };
          })}
        />
      )}
    </AdminShell>
  );
}

export default function Page() {
  return <Suspense fallback={<AdminSkeleton />}><Content /></Suspense>;
}
