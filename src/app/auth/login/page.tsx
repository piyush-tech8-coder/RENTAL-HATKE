import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to Rental Hatke with your mobile number (OTP) or email to save rentals, set price alerts, and claim student discount QR passes.",
};

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(
  raw: Record<string, string | string[] | undefined>,
  key: string
): string | undefined {
  const val = raw[key];
  return Array.isArray(val) ? val[0] : val;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  await connection();
  const raw = await searchParams;
  const rawNext = getParam(raw, "next") ?? "/account";
  const nextPath =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";
  const initialError = getParam(raw, "error");

  const supabaseReady = isSupabaseConfigured();

  if (supabaseReady) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        redirect(nextPath);
      }
    } catch (err) {
      // Allow Next.js redirect error to propagate; ignore network/client errors
      if (
        err &&
        typeof err === "object" &&
        "digest" in err &&
        String((err as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")
      ) {
        throw err;
      }
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6 px-4 py-10 sm:px-6 sm:py-14">
      <div className="space-y-2 text-center">
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-900">
          <Lock className="h-3.5 w-3.5" />
          Secure OTP login
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
          Sign in to Rental Hatke
        </h1>
        <p className="text-sm text-neutral-600">
          Save listings, get target-price alerts, and claim student QR passes.
        </p>
      </div>

      <AuthPanel
        supabaseReady={supabaseReady}
        nextPath={nextPath}
        initialError={initialError}
      />
    </div>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md space-y-4 px-4 py-12">
          <div className="h-10 animate-pulse rounded-lg bg-neutral-200" />
          <div className="h-72 animate-pulse rounded-lg bg-neutral-200" />
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
