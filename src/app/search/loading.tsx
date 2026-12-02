export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="h-32 animate-pulse rounded-2xl bg-line/70" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-80 animate-pulse rounded-2xl bg-line/70 lg:col-span-3" />
        <div className="space-y-4 lg:col-span-9">
          <div className="h-56 animate-pulse rounded-2xl bg-line/70" />
          <div className="h-56 animate-pulse rounded-2xl bg-line/70" />
        </div>
      </div>
    </div>
  );
}