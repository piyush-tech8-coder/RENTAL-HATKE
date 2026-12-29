import { NextResponse } from "next/server";
import { rejectUnlessAdmin } from "@/lib/admin/guard";
import { bool, isHttpUrl, isUuid, num, str } from "@/lib/admin/validate";
import { createAdminClient } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST: set a vendor's price for this listing (creates the link if needed, adds a new price record). */
export async function POST(request: Request, { params }: Ctx) {
  const denied = await rejectUnlessAdmin();
  if (denied) return denied;

  const { id: listingId } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!isUuid(listingId) || !body || !isUuid(body.providerId)) {
    return NextResponse.json({ error: "Choose a vendor." }, { status: 400 });
  }

  const base = num(body.basePrice);
  const taxes = Math.max(0, num(body.taxesAndFees));
  const deposit = Math.max(0, num(body.deposit));
  const bookingUrl = str(body.bookingUrl, 500);
  if (base <= 0 || base > 10_000_000) {
    return NextResponse.json({ error: "Enter a price greater than 0." }, { status: 400 });
  }
  if (!isHttpUrl(bookingUrl)) {
    return NextResponse.json({ error: "Booking link must start with http:// or https://" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: pl, error: plErr } = await db
    .from("provider_listings")
    .upsert(
      {
        listing_id: listingId,
        provider_id: body.providerId,
        external_id: str(body.externalId, 80) || `manual-${listingId.slice(0, 8)}`,
        affiliate_url: bookingUrl,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "listing_id,provider_id" }
    )
    .select("id")
    .single();
  if (plErr || !pl) return NextResponse.json({ error: plErr?.message ?? "Could not save." }, { status: 500 });

  const { error } = await db.from("price_snapshots").insert({
    provider_listing_id: pl.id,
    base_price: base,
    taxes_and_fees: taxes,
    total_price: base + taxes,
    currency: "INR",
    deposit,
    cancellation_policy: str(body.cancellationPolicy, 200) || "Standard cancellation",
    free_cancellation: bool(body.freeCancellation),
    availability_status: "available",
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ providerListingId: pl.id });
}

/** DELETE ?pl=<provider_listing_id>: hides a vendor's price from the public site. */
export async function DELETE(request: Request, { params }: Ctx) {
  const denied = await rejectUnlessAdmin();
  if (denied) return denied;

  const { id: listingId } = await params;
  const pl = new URL(request.url).searchParams.get("pl");
  if (!isUuid(listingId) || !isUuid(pl)) return NextResponse.json({ error: "Bad request." }, { status: 400 });

  const { error } = await createAdminClient()
    .from("provider_listings")
    .update({ is_active: false })
    .eq("id", pl)
    .eq("listing_id", listingId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
