import { LoadingLabel, PageHeadingSkeleton, Skeleton } from "@/components/Skeleton";

/** Admin settings — form sections + email log. */
export default function Loading() {
  return (
    <div className="space-y-6">
      <LoadingLabel text="Loading settings" />
      <PageHeadingSkeleton />

      <div className="rounded-sm border border-ink/10 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-7 w-28 rounded-full" />
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="h-3 w-28" />
              <Skeleton className="mt-2 h-10 w-full rounded-sm" />
            </div>
          ))}
        </div>
        <Skeleton className="mt-5 h-10 w-36 rounded-full" />
      </div>

      <div className="rounded-sm border border-ink/10 bg-white p-5">
        <Skeleton className="h-5 w-36" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 border-b border-ink/5 pb-3">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
