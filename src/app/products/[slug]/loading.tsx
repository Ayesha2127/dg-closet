import { LoadingLabel, Skeleton } from "@/components/Skeleton";

/** Product detail — breadcrumb, gallery, purchase panel. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-14 sm:px-8">
      <LoadingLabel text="Loading product" />
      <Skeleton className="h-3 w-64" />

      <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <Skeleton className="aspect-[3/4] w-full rounded-sm" />
          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-5 sm:gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] w-full rounded-xl" />
            ))}
          </div>
        </div>

        <div className="lg:pt-4">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="mt-4 h-10 w-3/4 sm:h-12" />
          <Skeleton className="mt-5 h-6 w-24" />

          <Skeleton className="mt-8 h-3 w-16" />
          <div className="mt-3 flex flex-wrap gap-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-16 rounded-full" />
            ))}
          </div>

          <Skeleton className="mt-7 h-3 w-20" />
          <div className="mt-3 flex flex-wrap gap-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-20 rounded-full" />
            ))}
          </div>

          <div className="mt-8 space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-3 w-2/3" />
          </div>

          <div className="mt-9 flex gap-3">
            <Skeleton className="h-12 w-36 rounded-full" />
            <Skeleton className="h-12 w-36 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
