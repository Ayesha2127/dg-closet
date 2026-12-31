import { LoadingLabel, PageHeadingSkeleton, Skeleton } from "@/components/Skeleton";

/** Admin products — heading, collections manager, product rows. */
export default function Loading() {
  return (
    <div className="space-y-6">
      <LoadingLabel text="Loading products" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeadingSkeleton />
        <Skeleton className="h-10 w-32 rounded-full" />
      </div>

      <div className="rounded-sm border border-ink/10 bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-3 w-56" />
        </div>
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 border-b border-ink/5 pb-3">
              <Skeleton className="h-4 w-40" />
              <div className="flex gap-2">
                <Skeleton className="h-8 w-16 rounded-full" />
                <Skeleton className="h-8 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-sm border border-ink/10 bg-white p-5">
        <Skeleton className="h-5 w-32" />
        <div className="mt-4 space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-ink/5 pb-4">
              <Skeleton className="h-14 w-12 rounded-sm" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="ml-auto h-4 w-20" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-8 w-16 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
