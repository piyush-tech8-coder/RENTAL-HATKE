"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogIn,
  Mail,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface LoginFormProps {
  supabaseReady: boolean;
  nextPath: string;
  initialError?: string;
}

type AuthMode = "signin" | "signup" | "magic";

/**
 * Supabase Email Login client form supporting:
 * 1) Passwordless Magic Link (OTP)
 * 2) Email + Password Sign In / Sign Up
 */
export function LoginForm({
  supabaseReady,
  nextPath,
  initialError,
}: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError ?? null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabaseReady) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const cleanEmail = email.trim().toLowerCase();

      if (mode === "magic") {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          nextPath
        )}`;
        const { error } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        setSuccessMsg(
          `Magic login link sent to ${cleanEmail}. Open the link in your inbox to continue.`
        );
        return;
      }

      if (mode === "signup") {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          nextPath
        )}`;
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        // Supabase returns an empty identities array when email confirmation is on and the email already exists
        if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          setErrorMsg(
            "An account with this email already exists. Switch to Sign In or use a Magic Link."
          );
          return;
        }
        // If email confirmation is disabled in Supabase, user has an active session immediately
        if (data.session) {
          router.replace(nextPath);
          router.refresh();
          return;
        }
        setSuccessMsg(
          `Account created for ${cleanEmail}. Check your email to confirm your address before signing in.`
        );
        return;
      }

      // Sign In with email + password
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch {
      setErrorMsg("Unexpected authentication error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
      {!supabaseReady && (
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-soft p-4 text-xs text-ink">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" />
          <div className="space-y-1">
            <p className="font-semibold">Supabase Auth Not Connected Yet</p>
            <p className="leading-relaxed text-ink">
              Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
              <code>.env.local</code> and run the Phase 2 SQL migrations to
              enable live student &amp; renter sign-in.
            </p>
          </div>
        </div>
      )}

      {/* Auth Mode Switcher */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-soft p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className={`rounded-2xl py-2 transition ${
            mode === "signin"
              ? "bg-white text-ink "
              : "text-ink-soft hover:text-brand"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className={`rounded-2xl py-2 transition ${
            mode === "signup"
              ? "bg-white text-ink "
              : "text-ink-soft hover:text-brand"
          }`}
        >
          Create Account
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("magic");
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className={`rounded-2xl py-2 transition ${
            mode === "magic"
              ? "bg-white text-ink "
              : "text-ink-soft hover:text-brand"
          }`}
        >
          Magic Link
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <Mail className="h-3.5 w-3.5 text-ink-soft" />
            Email address
          </span>
          <input
            type="email"
            required
            autoComplete="email"
            disabled={!supabaseReady || loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@college.edu or you@example.com"
            className="w-full rounded-2xl border border-line px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none disabled:bg-soft"
          />
        </label>

        {mode !== "magic" && (
          <label className="block space-y-1.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <KeyRound className="h-3.5 w-3.5 text-ink-soft" />
              Password
            </span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              disabled={!supabaseReady || loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-2xl border border-line px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none disabled:bg-soft"
            />
          </label>
        )}

        {errorMsg && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-line bg-soft px-3.5 py-3 text-xs font-medium text-ink">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>{successMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!supabaseReady || loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ink disabled:opacity-50"
        >
          {mode === "magic" ? (
            <>
              <Sparkles className="h-4 w-4" />
              <span>{loading ? "Sending link..." : "Send Magic Login Link"}</span>
            </>
          ) : mode === "signup" ? (
            <>
              <UserPlus className="h-4 w-4" />
              <span>{loading ? "Creating account..." : "Create Account"}</span>
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              <span>{loading ? "Signing in..." : "Sign In"}</span>
            </>
          )}
        </button>
      </form>

      <div className="border-t border-line pt-4 text-center text-xs text-ink-soft">
        Row Level Security ensures your saved rentals, price alerts, and student
        coupons remain strictly private to your account.{" "}
        <Link href="/search" className="font-semibold text-ink hover:underline">
          Browse Pune rentals
        </Link>
      </div>
    </div>
  );
}
