import { NextResponse } from "next/server";
import { uploadImage } from "@/lib/admin/images";
import { isUuid, num, str } from "@/lib/admin/validate";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const MAX_PHOTOS = 3;
const MAX_PER_DAY = 5;

/**
 * POST multipart: listingId, rating (1-5), comment, authorName?, files[] (up to 3 photos).
 * Signed-in users only. One review per listing per user, max 5 per day. Reviews start as
 * "pending" and appear after an admin approves them.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Reviews are not available yet." }, { status: 503 });
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return NextResponse.json({ error: "Sign in to write a review." }, { status: 401 });

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Invalid form data." }, { status: 400 });

  const listingId = form.get("listingId");
  const rating = Math.round(num(form.get("rating")));
  const comment = str(form.get("comment"), 1000);
  const authorName = str(form.get("authorName"), 40) || "Verified renter";
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);

  if (!isUuid(listingId)) return NextResponse.json({ error: "Bad listing." }, { status: 400 });
  if (rating < 1 || rating > 5) return NextResponse.json({ error: "Choose a rating from 1 to 5." }, { status: 400 });
  if (comment.length < 10) {
    return NextResponse.json({ error: "Please write at least 10 characters." }, { status: 400 });
  }
  if (files.length > MAX_PHOTOS) {
    return NextResponse.json({ error: `You can add up to ${MAX_PHOTOS} photos.` }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: listing } = await db.from("listings").select("id").eq("id", listingId).eq("is_active", true).maybeSingle();
  if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const { count: recent } = await db
    .from("reviews")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", dayAgo);
  if ((recent ?? 0) >= MAX_PER_DAY) {
    return NextResponse.json({ error: "Daily review limit reached. Try again tomorrow." }, { status: 429 });
  }

  const { data: existing } = await db
    .from("reviews")
    .select("id")
    .eq("user_id", user.id)
    .eq("listing_id", listingId)
    .maybeSingle();
  if (existing) return NextResponse.json({ error: "You have already reviewed this listing." }, { status: 409 });

  const photos: string[] = [];
  for (const file of files) {
    const res = await uploadImage(file, "review-photos", user.id);
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    photos.push(res.url);
  }

  const { error } = await db.from("reviews").insert({
    listing_id: listingId,
    user_id: user.id,
    author_name: authorName,
    rating,
    comment,
    photos,
    status: "pending",
  });
  if (error) return NextResponse.json({ error: "Could not save your review." }, { status: 500 });

  return NextResponse.json({ ok: true, message: "Thanks! Your review will appear after a quick check." });
}
