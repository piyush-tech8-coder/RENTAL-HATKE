export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-soft">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-ink animate-pulse">
          <span className="text-xl font-semibold">RH</span>
        </div>
        <p className="text-ink-soft">Loading Rental Hatke…</p>
      </div>
    </div>
  );
}