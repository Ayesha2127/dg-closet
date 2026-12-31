import { LoadingLabel, PageHeadingSkeleton, Skeleton } from "@/components/Skeleton";

/** Admin orders list — filter bar + order rows. */
export default function Loading() {
  return (
    <div className="space-y-6">
      <LoadingLabel text="Loading orders" />
      <PageHeadingSkeleton />
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-10 w-64 rounded-full" />
        <Skeleton className="h-10 w-36 rounded-full" />
      </div>
      <div className="rounded-sm border border-ink/10 bg-white p-5">
        <div className="space-y-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 border-b border-ink/5 pb-4">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
