import { LoadingLabel, PageHeadingSkeleton, Skeleton } from "@/components/Skeleton";

/** Admin order detail — header, items, proof, status actions. */
export default function Loading() {
  return (
    <div className="space-y-6">
      <LoadingLabel text="Loading order" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeadingSkeleton />
        <Skeleton className="h-7 w-40 rounded-full" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-sm border border-ink/10 bg-white p-5">
          <Skeleton className="h-5 w-32" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex justify-between gap-4 border-b border-ink/5 pb-3">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-sm border border-ink/10 bg-white p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-4 aspect-[3/4] w-full rounded-sm" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-full" />
          </div>
        </div>
      </div>

      <div className="rounded-sm border border-ink/10 bg-white p-5">
        <Skeleton className="h-5 w-36" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-ink/5 pb-3">
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="ml-auto h-3 w-28" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
