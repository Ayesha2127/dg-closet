import {
  LoadingLabel,
  PageHeadingSkeleton,
  ProductCardSkeleton,
  Skeleton,
} from "@/components/Skeleton";

/** Collections / shop catalogue — filter bar + product grid. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-14 sm:px-8">
      <LoadingLabel text="Loading collections" />
      <PageHeadingSkeleton />
      <div className="mt-8 flex flex-wrap gap-2.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
