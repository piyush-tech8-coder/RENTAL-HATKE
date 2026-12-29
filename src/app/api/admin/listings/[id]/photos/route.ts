import { NextResponse } from "next/server";
import { rejectUnlessAdmin } from "@/lib/admin/guard";
import { removeImageByUrl, uploadImage } from "@/lib/admin/images";
import { isUuid } from "@/lib/admin/validate";
import { createAdminClient } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ id: string }> };
const MAX_PHOTOS = 12;

/** POST multipart (field "files"): upload photos to a listing. */
export async function POST(request: Request, { params }: Ctx) {
  const denied = await rejectUnlessAdmin();
  if (denied) return denied;

  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: "Bad listing id." }, { status: 400 });

  const form = await request.formData().catch(() => null);
  const files = (form?.getAll("files") ?? []).filter((f): f is File => f instanceof File);
  if (files.length === 0) return NextResponse.json({ error: "Choose at least one photo." }, { status: 400 });

  const db = createAdminClient();
  const { data: listing } = await db.from("listings").select("photos").eq("id", id).maybeSingle();
  if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

  const current = (listing.photos as string[] | null) ?? [];
  if (current.length + files.length > MAX_PHOTOS) {
    return NextResponse.json({ error: `A listing can have at most ${MAX_PHOTOS} photos.` }, { status: 400 });
  }

  const added: string[] = [];
  for (const file of files) {
    const res = await uploadImage(file, "listing-photos", id);
    if (!res.ok) return NextResponse.json({ error: res.error, added }, { status: 400 });
    added.push(res.url);
  }

  const photos = [...current, ...added];
  const { error } = await db.from("listings").update({ photos }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ photos });
}

/** DELETE body {url}: remove one photo. */
export async function DELETE(request: Request, { params }: Ctx) {
  const denied = await rejectUnlessAdmin();
  if (denied) return denied;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { url?: string } | null;
  if (!isUuid(id) || !body?.url) return NextResponse.json({ error: "Bad request." }, { status: 400 });

  const db = createAdminClient();
  const { data: listing } = await db.from("listings").select("photos").eq("id", id).maybeSingle();
  if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

  const photos = ((listing.photos as string[] | null) ?? []).filter((p) => p !== body.url);
  const { error } = await db.from("listings").update({ photos }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await removeImageByUrl(body.url, "listing-photos");
  return NextResponse.json({ photos });
}
