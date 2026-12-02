export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="h-48 animate-pulse rounded-2xl bg-line/70" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="h-64 animate-pulse rounded-2xl bg-line/70" />
        </div>
        <div className="space-y-4">
          <div className="h-56 animate-pulse rounded-2xl bg-line/70" />
          <div className="h-48 animate-pulse rounded-2xl bg-line/70" />
        </div>
      </div>
    </div>
  );
}