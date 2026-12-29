import { NextResponse } from "next/server";
import { rejectUnlessAdmin } from "@/lib/admin/guard";
import { bool, isHttpUrl, isUuid, normalizeWhatsapp, str } from "@/lib/admin/validate";
import { slugify } from "@/lib/ingest/normalize";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/admin/vendors: create a vendor, or update one when `id` is given. */
export async function POST(request: Request) {
  const denied = await rejectUnlessAdmin();
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });

  const name = str(body.name, 80);
  const websiteUrl = str(body.websiteUrl, 300);
  const whatsappRaw = str(body.whatsapp, 20);
  const whatsapp = normalizeWhatsapp(whatsappRaw);

  if (name.length < 2) return NextResponse.json({ error: "Vendor name is required." }, { status: 400 });
  if (websiteUrl && !isHttpUrl(websiteUrl)) {
    return NextResponse.json({ error: "Website must start with http:// or https://" }, { status: 400 });
  }
  if (whatsappRaw && !whatsapp) {
    return NextResponse.json({ error: "Enter a valid 10-digit Indian WhatsApp number." }, { status: 400 });
  }

  const db = createAdminClient();
  const fields = {
    name,
    website_url: websiteUrl || "https://rentalhatke.example",
    whatsapp_number: whatsapp || null,
    notes: str(body.notes, 500) || null,
    is_active: body.isActive === undefined ? true : bool(body.isActive),
  };

  if (isUuid(body.id)) {
    const { error } = await db.from("providers").update(fields).eq("id", body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ id: body.id });
  }

  let slug = slugify(name) || "vendor";
  const { data: clash } = await db.from("providers").select("id").eq("slug", slug).maybeSingle();
  if (clash) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  const { data, error } = await db
    .from("providers")
    .insert({ ...fields, slug, adapter_key: "manual" })
    .select("id")
    .single();
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Insert failed." }, { status: 500 });
  return NextResponse.json({ id: data.id });
}
