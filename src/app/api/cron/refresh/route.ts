import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { runPriceRefresh } from "@/lib/providers/registry";

function secretsMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function extractToken(request: Request): string {
  const authHeader = request.headers.get("authorization") ?? "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return (request.headers.get("x-cron-secret") ?? "").trim();
}

async function handleRefresh(request: Request) {
  const configuredSecret = (process.env.CRON_SECRET ?? "").trim();
  if (
    !configuredSecret ||
    configuredSecret === "replace-with-a-long-random-secret"
  ) {
    return NextResponse.json(
      {
        error:
          "CRON_SECRET is not configured in environment variables yet.",
      },
      { status: 503 }
    );
  }

  const providedToken = extractToken(request);
  if (!secretsMatch(providedToken, configuredSecret)) {
    return NextResponse.json(
      { error: "Unauthorized cron token." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const dryRun =
    searchParams.get("dryRun") === "1" ||
    searchParams.get("dryRun") === "true";
  const providerSlug = searchParams.get("provider") ?? undefined;

  try {
    const summary = await runPriceRefresh({ dryRun, providerSlug });
    return NextResponse.json(summary, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("Price refresh failed:", err);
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

/**
 * GET /api/cron/refresh
 * Supports Vercel Cron / curl probes authorized with `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: Request) {
  return handleRefresh(request);
}

/**
 * POST /api/cron/refresh
 * Invoked every 6 hours by GitHub Actions (`.github/workflows/refresh-prices.yml`).
 */
export async function POST(request: Request) {
  return handleRefresh(request);
}
