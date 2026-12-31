import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/catalog/types";
import {
  LEGACY_WINTER_SLUGS,
  productsForHomepageSection,
} from "@/lib/catalog/homepage";

/** The three Winter Collection pieces shown in the home showcase. */
export const WINTER_SLUGS = ["yildiz", "makhmal", "mehr"] as const;

export default function WinterCollection({ products }: { products: Product[] }) {
  const winter = productsForHomepageSection(products, "winter", LEGACY_WINTER_SLUGS);

  if (winter.length === 0) return null;

  return (
    <section aria-labelledby="winter-collection-heading">
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Link href="/collections" className="btn-outline shrink-0">
            Explore More
          </Link>
          <div className="ml-auto text-right">
            <div className="flex justify-end">
              <p className="eyebrow">Cold weather edit</p>
            </div>
            <h2
              id="winter-collection-heading"
              className="mt-3 font-serif text-4xl italic leading-none text-ink sm:text-5xl"
            >
              Winter <span className="text-mauve-deep">Collection</span>
            </h2>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:max-w-5xl">
          {winter.map((product, i) => (
            <ProductCard
              key={product.slug}
              product={product}
              priority={i < 4}
              showVideo
              infoStyle="inside"
              href={`/collections?collection=${product.collectionSlug}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
