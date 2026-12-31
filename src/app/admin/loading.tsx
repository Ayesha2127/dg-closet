import { LoadingLabel, PageHeadingSkeleton, Skeleton } from "@/components/Skeleton";

/** Admin overview — metric cards + recent orders list. */
export default function Loading() {
  return (
    <div className="space-y-8">
      <LoadingLabel text="Loading dashboard" />
      <PageHeadingSkeleton />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-sm border border-ink/10 bg-white p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-20" />
          </div>
        ))}
      </div>
      <div className="rounded-sm border border-ink/10 bg-white p-5">
        <Skeleton className="h-5 w-40" />
        <div className="mt-5 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
