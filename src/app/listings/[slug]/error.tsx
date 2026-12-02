"use client";

import { RefreshCw, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ListingError({ error, reset }: ErrorProps) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-white p-8 text-center">
        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <ArrowLeft className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-semibold text-ink">Listing not found</h1>
        <p className="mt-2 max-w-md text-ink-soft">
          This rental listing doesn&apos;t exist or has been removed.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 rounded-2xl border border-line bg-soft px-5 py-2.5 text-sm font-semibold text-ink hover:bg-soft"
          >
            Browse Rentals
          </Link>
        </div>
        {error.digest && (
          <p className="mt-4 text-xs font-mono text-ink-mute">
            Error ID: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}