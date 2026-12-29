import { NextResponse } from "next/server";
import { rejectUnlessAdmin } from "@/lib/admin/guard";
import { bool, isUuid, num, str } from "@/lib/admin/validate";
import { slugify } from "@/lib/ingest/normalize";
import { createAdminClient } from "@/lib/supabase/admin";

function toAmenities(v: unknown): string[] {
  const list = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  return list
    .map((a) => String(a).trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 20);
}

/** POST /api/admin/listings: create a listing, or update one when `id` is given. */
export async function POST(request: Request) {
  const denied = await rejectUnlessAdmin();
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });

  const title = str(body.title, 120);
  const area = str(body.area, 80);
  const description = str(body.description, 2000);
  if (!isUuid(body.cityId) || !isUuid(body.categoryId)) {
    return NextResponse.json({ error: "Pick a city and a category." }, { status: 400 });
  }
  if (title.length < 3 || area.length < 2) {
    return NextResponse.json({ error: "Title and area are required." }, { status: 400 });
  }

  const db = createAdminClient();
  const fields = {
    city_id: body.cityId,
    category_id: body.categoryId,
    title,
    area,
    description: description || title,
    amenities: toAmenities(body.amenities),
    max_guests: Math.min(20, Math.max(1, Math.round(num(body.maxGuests, 2)))),
    is_active: body.isActive === undefined ? true : bool(body.isActive),
    updated_at: new Date().toISOString(),
  };

  if (isUuid(body.id)) {
    const { error } = await db.from("listings").update(fields).eq("id", body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ id: body.id });
  }

  const { data: city } = await db.from("cities").select("slug").eq("id", body.cityId).maybeSingle();
  let slug = slugify(`${city?.slug ?? ""}-${title}`) || `listing-${Date.now()}`;
  const { data: clash } = await db.from("listings").select("id").eq("slug", slug).maybeSingle();
  if (clash) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  const { data, error } = await db.from("listings").insert({ ...fields, slug }).select("id, slug").single();
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Insert failed." }, { status: 500 });
  return NextResponse.json({ id: data.id, slug: data.slug });
}
