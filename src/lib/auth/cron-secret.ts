import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

/** Returns an error response when the request lacks a valid CRON_SECRET, otherwise null. */
export function rejectUnlessCronSecret(request: Request): NextResponse | null {
  const expected = (process.env.CRON_SECRET ?? "").trim();
  if (!expected || expected === "replace-with-a-long-random-secret") {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  const header = request.headers.get("authorization") ?? "";
  const provided = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : (request.headers.get("x-cron-secret") ?? "").trim();
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length === 0 || a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return null;
}
