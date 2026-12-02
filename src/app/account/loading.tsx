export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="h-24 animate-pulse rounded-2xl bg-line" />
      <div className="h-56 animate-pulse rounded-2xl bg-line" />
      <div className="h-56 animate-pulse rounded-2xl bg-line" />
      <div className="h-56 animate-pulse rounded-2xl bg-line" />
    </div>
  );
}