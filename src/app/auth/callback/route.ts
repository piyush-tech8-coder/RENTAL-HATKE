import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function resolveRedirectOrigin(request: Request, fallbackOrigin: string): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost && process.env.NODE_ENV !== "development") {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return fallbackOrigin;
}

/**
 * Auth callback Route Handler for Supabase email confirmations, OTP links, and Magic Links.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type") as EmailOtpType | null;
  const authErrorParam =
    searchParams.get("error_description") || searchParams.get("error");
  const rawNext = searchParams.get("next") ?? "/account";

  // Guard against open redirects by allowing only relative paths starting with "/"
  const nextPath =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";
  const redirectOrigin = resolveRedirectOrigin(request, origin);

  if (authErrorParam) {
    return NextResponse.redirect(
      `${redirectOrigin}/auth/login?next=${encodeURIComponent(nextPath)}&error=${encodeURIComponent(
        authErrorParam
      )}`
    );
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          return NextResponse.redirect(`${redirectOrigin}${nextPath}`);
        }
      } else if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType)) {
        const { error } = await supabase.auth.verifyOtp({
          type: rawType,
          token_hash: tokenHash,
        });
        if (!error) {
          return NextResponse.redirect(`${redirectOrigin}${nextPath}`);
        }
      }
    } catch (err) {
      console.error("Auth callback exchange error:", err);
    }
  }

  return NextResponse.redirect(
    `${redirectOrigin}/auth/login?next=${encodeURIComponent(nextPath)}&error=${encodeURIComponent(
      "Could not complete email sign-in. Please request a fresh link."
    )}`
  );
}
