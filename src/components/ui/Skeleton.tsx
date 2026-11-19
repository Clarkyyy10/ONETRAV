/** Placeholder block shown while server data loads. */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-card bg-surface-2 motion-safe:animate-pulse ${className}`}
    />
  );
}

/** Generic page-level loading layout: a header bar and a few content cards. */
export function PageSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-2xl space-y-4 py-6">
      <span className="sr-only">{label}…</span>
      <Skeleton className="h-7 w-1/3" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-40" />
      <Skeleton className="h-40" />
    </div>
  );
}
