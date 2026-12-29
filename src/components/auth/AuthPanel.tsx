"use client";

import { useState } from "react";
import { EmailCodeForm } from "@/components/auth/EmailCodeForm";
import { LoginForm } from "@/components/auth/LoginForm";
import { PhoneLoginForm } from "@/components/auth/PhoneLoginForm";

interface AuthPanelProps {
  supabaseReady: boolean;
  nextPath: string;
  initialError?: string;
}

/** Phone OTP (default) or email login, switched with a minimal segmented control. */
export function AuthPanel({ supabaseReady, nextPath, initialError }: AuthPanelProps) {
  const phoneLive = process.env.NEXT_PUBLIC_PHONE_OTP_ENABLED === "true";
  const [tab, setTab] = useState<"code" | "phone" | "email">(phoneLive ? "phone" : "code");

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Login method"
        className="grid grid-cols-3 gap-1 rounded-full bg-neutral-100 p-1 text-sm font-semibold"
      >
        {(
          [
            ["code", "Email code"],
            ["phone", "Mobile OTP"],
            ["email", "Password"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-full py-2 transition ${
              tab === key ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {initialError && tab === "phone" && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
          {initialError}
        </div>
      )}

      {tab === "code" ? (
        <EmailCodeForm supabaseReady={supabaseReady} nextPath={nextPath} />
      ) : tab === "phone" ? (
        <PhoneLoginForm supabaseReady={supabaseReady} nextPath={nextPath} />
      ) : (
        <LoginForm supabaseReady={supabaseReady} nextPath={nextPath} initialError={initialError} />
      )}
    </div>
  );
}
