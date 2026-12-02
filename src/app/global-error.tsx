"use client";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error &&
    typeof error === "object" &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
      ? (error as { digest: string }).digest
      : null;

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-soft px-4 font-sans text-ink">
        <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center">
          <h1 className="text-2xl font-semibold text-ink">
            Application Error
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            An unexpected error occurred. Please reload or try again.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="mt-6 inline-flex items-center justify-center rounded-2xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink"
          >
            Try Again
          </button>
          {digest && (
            <p className="mt-4 font-mono text-xs text-ink-mute">
              Error ID: {digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
