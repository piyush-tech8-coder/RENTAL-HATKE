import { NextResponse } from "next/server";
import { rejectUnlessAdmin } from "@/lib/admin/guard";
import { isUuid } from "@/lib/admin/validate";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST {id, status}: approve, reject or re-queue a review. Approved reviews update the listing rating. */
export async function POST(request: Request) {
  const denied = await rejectUnlessAdmin();
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as { id?: string; status?: string } | null;
  if (!body || !isUuid(body.id) || !["approved", "rejected", "pending"].includes(body.status ?? "")) {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: review, error } = await db
    .from("reviews")
    .update({ status: body.status })
    .eq("id", body.id)
    .select("listing_id")
    .single();
  if (error || !review) return NextResponse.json({ error: error?.message ?? "Review not found." }, { status: 500 });

  // Refresh the listing's rating from approved reviews (skip listings rated by Google, and when none are approved).
  const { data: listing } = await db
    .from("listings")
    .select("google_place_id")
    .eq("id", review.listing_id)
    .maybeSingle();
  if (!listing?.google_place_id) {
    const { data: approved } = await db
      .from("reviews")
      .select("rating")
      .eq("listing_id", review.listing_id)
      .eq("status", "approved");
    if (approved && approved.length > 0) {
      const avg = approved.reduce((s, r) => s + Number(r.rating), 0) / approved.length;
      await db
        .from("listings")
        .update({ rating_avg: Math.round(avg * 100) / 100, review_count: approved.length })
        .eq("id", review.listing_id);
    }
  }
  return NextResponse.json({ ok: true });
}
