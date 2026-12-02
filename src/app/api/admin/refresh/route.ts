import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin";
import { runPriceRefresh } from "@/lib/providers/registry";

/**
 * POST /api/admin/refresh
 * Admin-only Route Handler so authenticated admins on `/admin` can trigger a dry-run
 * or live price refresh without exposing `CRON_SECRET` to the browser.
 */
export async function POST(request: Request) {
  const session = await getAdminSession();

  if (session.status === "unconfigured") {
    return NextResponse.json(
      { error: "Supabase is not configured yet." },
      { status: 503 }
    );
  }

  if (session.status === "unauthenticated") {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  if (session.status === "forbidden") {
    return NextResponse.json(
      { error: "Forbidden: admin access is required." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const dryRun =
    searchParams.get("dryRun") === "1" || searchParams.get("dryRun") === "true";

  try {
    const summary = await runPriceRefresh({ dryRun });
    return NextResponse.json(summary, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("Admin price refresh failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error during price refresh.",
      },
      { status: 500 }
    );
  }
}
