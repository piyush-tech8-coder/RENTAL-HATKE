import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

/** For admin API routes: returns an error response, or null when the caller is a signed-in admin. */
export async function rejectUnlessAdmin(): Promise<NextResponse | null> {
  const session = await getAdminSession();
  if (session.status === "authorized") {
    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json({ error: "Supabase admin is not configured." }, { status: 503 });
    }
    return null;
  }
  if (session.status === "forbidden") {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }
  return NextResponse.json({ error: "Sign in as an admin." }, { status: 401 });
}
