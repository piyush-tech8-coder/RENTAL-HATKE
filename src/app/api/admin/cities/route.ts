import { NextResponse } from "next/server";
import { rejectUnlessAdmin } from "@/lib/admin/guard";
import { bool, isUuid, str } from "@/lib/admin/validate";
import { slugify } from "@/lib/ingest/normalize";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/admin/cities: create a city, or update one when `id` is given. */
export async function POST(request: Request) {
  const denied = await rejectUnlessAdmin();
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });

  const name = str(body.name, 80);
  const state = str(body.state, 80);
  if (name.length < 2 || state.length < 2) {
    return NextResponse.json({ error: "City name and state are required." }, { status: 400 });
  }
  const db = createAdminClient();
  const isActive = body.isActive === undefined ? true : bool(body.isActive);

  if (isUuid(body.id)) {
    const { error } = await db.from("cities").update({ name, state, is_active: isActive }).eq("id", body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ id: body.id });
  }

  const slug = slugify(name);
  if (!slug) return NextResponse.json({ error: "Invalid city name." }, { status: 400 });
  const { data: clash } = await db.from("cities").select("id").eq("slug", slug).maybeSingle();
  if (clash) return NextResponse.json({ error: "That city already exists." }, { status: 409 });

  const { data, error } = await db
    .from("cities")
    .insert({ name, state, slug, is_active: isActive })
    .select("id")
    .single();
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Insert failed." }, { status: 500 });
  return NextResponse.json({ id: data.id });
}
