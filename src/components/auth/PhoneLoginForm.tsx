"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Loader2, Smartphone } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface PhoneLoginFormProps {
  supabaseReady: boolean;
  nextPath: string;
}

const INDIAN_MOBILE = /^[6-9]\d{9}$/;
const RESEND_SECONDS = 30;

function friendlyError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("provider") || m.includes("sms") && m.includes("not")) {
    return "SMS login is not enabled yet. Turn on the Phone provider and connect an SMS service in Supabase.";
  }
  if (m.includes("rate") || m.includes("too many") || m.includes("security purposes")) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  if (m.includes("expired") || m.includes("invalid")) {
    return "That code is wrong or has expired. Check the SMS or request a new code.";
  }
  return message;
}

/** Indian mobile number + SMS one-time-code login using Supabase phone auth. */
export function PhoneLoginForm({ supabaseReady, nextPath }: PhoneLoginFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [digits, setDigits] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  const e164 = `+91${digits}`;

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  useEffect(() => {
    if (step === "otp") codeRef.current?.focus();
  }, [step]);

  async function sendCode() {
    if (!supabaseReady) return;
    if (!INDIAN_MOBILE.test(digits)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { error: err } = await createClient().auth.signInWithOtp({
        phone: e164,
        options: { channel: "sms" },
      });
      if (err) {
        setError(friendlyError(err.message));
        return;
      }
      setStep("otp");
      setCode("");
      setCooldown(RESEND_SECONDS);
    } catch {
      setError("Could not send the code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode() {
    if (!supabaseReady) return;
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from the SMS.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { error: err } = await createClient().auth.verifyOtp({
        phone: e164,
        token: code,
        type: "sms",
      });
      if (err) {
        setError(friendlyError(err.message));
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Could not verify the code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5 rounded-lg border border-neutral-200 bg-white p-6 sm:p-8">
      {!supabaseReady && (
        <div className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" />
          <p className="leading-relaxed">
            Supabase is not connected yet. Add your Supabase keys to <code>.env.local</code> to
            enable login.
          </p>
        </div>
      )}

      {step === "phone" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendCode();
          }}
          className="space-y-4"
        >
          <label className="block space-y-1.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
              <Smartphone className="h-3.5 w-3.5 text-neutral-500" />
              Mobile number
            </span>
            <div className="flex overflow-hidden rounded-lg border border-neutral-200 focus-within:border-neutral-900">
              <span className="flex items-center border-r border-neutral-200 bg-neutral-50 px-3 text-sm font-medium text-neutral-700">
                🇮🇳 +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                required
                disabled={!supabaseReady || loading}
                value={digits}
                onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="98765 43210"
                className="w-full px-3.5 py-2.5 text-sm tracking-wide text-neutral-900 outline-none disabled:bg-neutral-50"
              />
            </div>
          </label>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!supabaseReady || loading || digits.length !== 10}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-700 active:scale-[0.99] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            {loading ? "Sending code…" : "Send OTP"}
          </button>
          <p className="text-center text-xs text-neutral-500">
            We will text a 6-digit code to this number. Standard SMS rates may apply.
          </p>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verifyCode();
          }}
          className="space-y-4"
        >
          <div className="space-y-1">
            <p className="text-sm font-semibold text-neutral-900">Enter the 6-digit code</p>
            <p className="text-xs text-neutral-500">
              Sent to +91 {digits.slice(0, 5)} {digits.slice(5)}{" "}
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setError(null);
                }}
                className="font-semibold text-neutral-900 underline underline-offset-2"
              >
                Change
              </button>
            </p>
          </div>

          <input
            ref={codeRef}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            disabled={loading}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="••••••"
            aria-label="6-digit OTP"
            className="w-full rounded-lg border border-neutral-200 px-3.5 py-3 text-center text-2xl font-semibold tracking-[0.5em] text-neutral-900 outline-none focus:border-neutral-900"
          />

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-700 active:scale-[0.99] disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Verifying…" : "Verify & sign in"}
          </button>

          <button
            type="button"
            disabled={cooldown > 0 || loading}
            onClick={() => void sendCode()}
            className="w-full text-center text-xs font-semibold text-neutral-900 underline underline-offset-2 disabled:text-neutral-400 disabled:no-underline"
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        </form>
      )}
    </div>
  );
}
