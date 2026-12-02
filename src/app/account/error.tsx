"use client";

import { RefreshCw, LogIn } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

interface ErrorProps {
  error: unknown;
  retry: () => void;
}

export default function AccountError({ error, retry }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error &&
    typeof error === "object" &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
      ? (error as { digest: string }).digest
      : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:px-6">
      <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-white p-8 text-center">
        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <LogIn className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-semibold text-ink">Unable to load account</h1>
        <p className="mt-2 max-w-md text-ink-soft">
          We couldn&apos;t load your saved listings and alerts. Please try again.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
          <Link
            href="/auth/login?next=/account"
            className="inline-flex items-center gap-2 rounded-2xl border border-line bg-soft px-5 py-2.5 text-sm font-semibold text-ink hover:bg-soft"
          >
            Sign In
          </Link>
        </div>
        {digest && (
          <p className="mt-4 font-mono text-xs text-ink-mute">
            Error ID: {digest}
          </p>
        )}
      </div>
    </div>
  );
}
