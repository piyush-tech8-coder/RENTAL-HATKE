import Link from "next/link";
import { Home, Search, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-soft px-4">
      <div className="mx-auto max-w-md text-center">
        <h1 className="text-6xl font-semibold text-ink-mute">404</h1>
        <h2 className="mt-4 text-2xl font-semibold text-ink">Page not found</h2>
        <p className="mt-2 text-ink-soft">
          Sorry, we couldn&apos;t find the page you&apos;re looking for.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink"
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-soft"
          >
            <Search className="h-4 w-4" />
            Search Rentals
          </Link>
          <Link
            href="/guide"
            className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-soft"
          >
            <Compass className="h-4 w-4" />
            Pune Guide
          </Link>
        </div>
      </div>
    </div>
  );
}