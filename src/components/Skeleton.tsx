/**
 * Skeleton primitives — static placeholders shown while a route renders.
 * Colour only, no shimmer gradients: reduced-motion users get a still block
 * (globals.css neutralises animate-pulse).
 */

export function Skeleton({
  className = "",
}: {
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-sm bg-ink/[0.06] ${className}`}
    />
  );
}

/** Visually hidden label so screen readers know the page is loading. */
export function LoadingLabel({ text = "Loading" }: { text?: string }) {
  return (
    <span role="status" className="sr-only">
      {text}…
    </span>
  );
}

/** Product-card shaped placeholder (cover + two text lines). */
export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[3/4] w-full rounded-[1.25rem]" />
      <Skeleton className="mt-4 h-4 w-3/4" />
      <Skeleton className="mt-2 h-3 w-1/2" />
    </div>
  );
}

/** Page heading placeholder used at the top of every loading view. */
export function PageHeadingSkeleton() {
  return (
    <div>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-9 w-56 sm:h-11 sm:w-72" />
    </div>
  );
}
