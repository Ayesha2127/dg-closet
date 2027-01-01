import Link from "next/link";
import Image from "next/image";
import type { Collection, Product } from "@/lib/catalog/types";
import { isVideoSrc } from "@/lib/catalog/types";
import {
  collectionPriceRange,
  featuredCollections,
} from "@/lib/catalog/homepage";
import { formatPrice } from "@/data/products";
import MotionVideo from "@/components/MotionVideo";
import WishlistButton from "@/components/WishlistButton";
import QuickAddButton from "@/components/QuickAddButton";

export const FEATURED_COLLECTION_SLUGS = [
  "siyaah",
  "dhanak",
  "jhilk",
  "gulnaar",
] as const;

function priceLabel(collection: Collection, products: Product[]): string {
  if (collection.outOfStock) return "Out of stock";
  const range = collectionPriceRange(collection.slug, products);
  if (!range) return "Price to be announced";
  if (range.min === range.max) return formatPrice(range.min);
  return `${formatPrice(range.min)} – ${formatPrice(range.max)}`;
}

export default function FeaturedCollections({
  collections,
  products,
}: {
  collections: Collection[];
  products: Product[];
}) {
  const featured = featuredCollections(collections);
  const videoFor = new Map<string, string>();
  for (const p of products) {
    if (videoFor.has(p.collectionSlug)) continue;
    const v = p.video ?? p.images.find((src) => isVideoSrc(src));
    if (v) videoFor.set(p.collectionSlug, v);
  }

  if (featured.length === 0) return null;

  return (
    <section
      aria-labelledby="featured-collections-heading"
      className="bg-gradient-to-b from-rose/50 via-rose/20 to-ivory"
    >
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Curated for you</p>
            <h2
              id="featured-collections-heading"
              className="mt-3 font-serif text-4xl text-chocolate sm:text-5xl"
            >
              Featured Collection
            </h2>
          </div>
          <Link href="/collections" className="btn-outline shrink-0">
            Explore More
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {featured.map((collection) => {
            const video =
              collection.coverVideo ?? videoFor.get(collection.slug) ?? null;
            const collectionProducts = products.filter(
              (p) => p.published && p.collectionSlug === collection.slug,
            );
            const product =
              collectionProducts.find((p) => p.featured) ?? collectionProducts[0];
            return (
              <div
                key={collection.slug}
                className="group relative aspect-[3/4] overflow-hidden rounded-[1.75rem] border-2 border-mauve-deep bg-ivory-deep shadow-soft"
              >
                <Link
                  href={`/collections?collection=${collection.slug}`}
                  className="absolute inset-0"
                >
                  {video ? (
                    <MotionVideo
                      src={video}
                      poster={collection.coverImage ?? undefined}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-soft group-hover:scale-[1.05]"
                    />
                  ) : (
                    collection.coverImage && (
                      <Image
                        src={collection.coverImage}
                        alt={collection.name}
                        fill
                        sizes="(max-width: 640px) 50vw, 25vw"
                        quality={65}
                        className="object-cover transition-transform duration-700 ease-soft group-hover:scale-[1.05]"
                      />
                    )
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-chocolate/80 via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-ivory/90 px-2.5 py-1 text-[0.65rem] font-medium text-ink shadow-soft sm:left-4 sm:top-4 sm:px-3 sm:text-xs">
                    {priceLabel(collection, products)}
                  </span>
                  <span className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5">
                    <span className="block break-words font-serif text-lg uppercase leading-tight text-ivory sm:text-2xl">
                      {collection.name}
                    </span>
                    <span className="mt-1 block text-[0.6rem] uppercase tracking-[0.2em] text-rose opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:text-[0.65rem] sm:tracking-[0.25em]">
                      View collection
                    </span>
                  </span>
                </Link>

                {product && (
                  <div className="pointer-events-none absolute right-2 top-2 flex flex-col gap-2">
                    <div className="pointer-events-auto">
                      <WishlistButton slug={product.slug} />
                    </div>
                    <QuickAddButton product={product} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
