"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

const input =
  "w-full rounded-lg border border-neutral-200 px-3.5 py-3 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none disabled:bg-neutral-100";

/** Passwordless login with a one-time code sent by email (free to run). */
export function EmailCodeForm({ supabaseReady, nextPath }: { supabaseReady: boolean; nextPath: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  async function sendCode() {
    setBusy(true);
    setError(null);
    const { error: err } = await createClient().auth.signInWithOtp({ email: email.trim().toLowerCase() });
    setBusy(false);
    if (err) return setError(err.message);
    setSent(true);
    setWait(60);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabaseReady || busy) return;
    if (!sent) return sendCode();
    setBusy(true);
    setError(null);
    const { error: err } = await createClient().auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code.trim(),
      type: "email",
    });
    setBusy(false);
    if (err) return setError("That code didn’t work. Check it or ask for a new one.");
    router.replace(nextPath);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-neutral-200 bg-white p-6">
      {!supabaseReady && <p className="text-xs text-neutral-500">Connect Supabase in .env.local to enable login.</p>}
      <input type="email" required autoComplete="email" aria-label="Email address" placeholder="you@college.edu" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!supabaseReady || sent} className={input} />
      {sent && (
        <input inputMode="numeric" autoComplete="one-time-code" required aria-label="Login code" placeholder="Code from your email" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className={`${input} tracking-widest`} />
      )}
      {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
      <button type="submit" disabled={!supabaseReady || busy} className="w-full rounded-full bg-neutral-900 py-3 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? "Please wait…" : sent ? "Verify and sign in" : "Email me a code"}
      </button>
      {sent && (
        <button type="button" disabled={wait > 0 || busy} onClick={sendCode} className="w-full text-xs font-medium text-neutral-500 disabled:opacity-60">
          {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
        </button>
      )}
    </form>
  );
}
