import { LoadingLabel, PageHeadingSkeleton, Skeleton } from "@/components/Skeleton";

/** Admin audit log — intro + entry rows. */
export default function Loading() {
  return (
    <div className="space-y-6">
      <LoadingLabel text="Loading audit log" />
      <div>
        <PageHeadingSkeleton />
        <Skeleton className="mt-4 h-3 w-2/3 max-w-xl" />
      </div>

      <div className="rounded-sm border border-ink/10 bg-white p-5">
        <div className="space-y-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex items-start justify-between gap-4 border-b border-ink/5 pb-4">
              <div>
                <Skeleton className="h-4 w-48" />
                <Skeleton className="mt-2 h-3 w-72" />
              </div>
              <Skeleton className="h-3 w-28 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
