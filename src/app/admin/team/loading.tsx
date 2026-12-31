import { LoadingLabel, PageHeadingSkeleton, Skeleton } from "@/components/Skeleton";

/** Admin team & access — intro, add-member form, member cards. */
export default function Loading() {
  return (
    <div className="space-y-6">
      <LoadingLabel text="Loading team and access" />
      <div>
        <PageHeadingSkeleton />
        <Skeleton className="mt-4 h-3 w-2/3 max-w-xl" />
      </div>

      <div className="rounded-sm border border-ink/10 bg-white p-5">
        <Skeleton className="h-5 w-40" />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-10 w-full rounded-sm" />
          <Skeleton className="h-10 w-full rounded-sm" />
          <Skeleton className="h-10 w-full rounded-sm" />
        </div>
        <Skeleton className="mt-4 h-10 w-32 rounded-full" />
      </div>

      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-sm border border-ink/10 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Skeleton className="h-4 w-40" />
                <Skeleton className="mt-2 h-3 w-56" />
              </div>
              <Skeleton className="h-7 w-24 rounded-full" />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {Array.from({ length: 4 }).map((_, j) => (
                <Skeleton key={j} className="h-7 w-24 rounded-full" />
              ))}
            </div>
            <div className="mt-4 border-t border-ink/5 pt-3">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-2 h-3 w-64" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
