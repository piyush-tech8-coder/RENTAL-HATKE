import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * POST /api/alerts
 * Creates or updates a target-price alert for `(user_id, listing_id)` under RLS.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured yet." },
      { status: 503 }
    );
  }

  let listingId = "";
  let targetPrice = 0;
  try {
    const body = (await request.json()) as {
      listingId?: string;
      targetPrice?: number | string;
    };
    listingId = (body.listingId ?? "").trim();
    targetPrice = Number(body.targetPrice);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!UUID_REGEX.test(listingId) || !Number.isFinite(targetPrice) || targetPrice <= 0) {
    return NextResponse.json(
      { error: "Valid listingId and positive targetPrice are required." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("price_alerts")
    .upsert(
      {
        user_id: user.id,
        listing_id: listingId,
        target_price: Math.round(targetPrice),
        is_active: true,
      },
      { onConflict: "user_id,listing_id" }
    )
    .select("id, target_price, is_active")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Failed to save price alert." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    alert: {
      id: data.id as string,
      targetPrice: Number(data.target_price),
      isActive: Boolean(data.is_active),
    },
  });
}

/**
 * PATCH /api/alerts
 * Toggles `is_active` or updates `target_price` for the signed-in user's alert under RLS.
 */
export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured yet." },
      { status: 503 }
    );
  }

  let alertId = "";
  let isActive: boolean | undefined;
  let targetPrice: number | undefined;
  try {
    const body = (await request.json()) as {
      alertId?: string;
      isActive?: boolean;
      targetPrice?: number | string;
    };
    alertId = (body.alertId ?? "").trim();
    if (typeof body.isActive === "boolean") isActive = body.isActive;
    if (body.targetPrice !== undefined) targetPrice = Number(body.targetPrice);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!UUID_REGEX.test(alertId)) {
    return NextResponse.json({ error: "Valid alertId is required." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (isActive !== undefined) updates.is_active = isActive;
  if (targetPrice !== undefined) {
    if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
      return NextResponse.json(
        { error: "targetPrice must be positive." },
        { status: 400 }
      );
    }
    updates.target_price = Math.round(targetPrice);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No fields to update." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("price_alerts")
    .update(updates)
    .eq("id", alertId)
    .eq("user_id", user.id)
    .select("id, target_price, is_active")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Failed to update alert." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    alert: {
      id: data.id as string,
      targetPrice: Number(data.target_price),
      isActive: Boolean(data.is_active),
    },
  });
}

/**
 * DELETE /api/alerts
 * Deletes an alert owned by the authenticated user under RLS (`auth.uid() = user_id`).
 */
export async function DELETE(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured yet." },
      { status: 503 }
    );
  }

  let alertId = "";
  try {
    const body = (await request.json()) as { alertId?: string };
    alertId = (body.alertId ?? "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!UUID_REGEX.test(alertId)) {
    return NextResponse.json({ error: "Valid alertId is required." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { error } = await supabase
    .from("price_alerts")
    .delete()
    .eq("id", alertId)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
