import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/catalog/types";
import {
  LEGACY_NEW_ARRIVAL_SLUGS,
  productsForHomepageSection,
} from "@/lib/catalog/homepage";

/** Exactly the four products shown under New Arrivals, in this order. */
export const NEW_ARRIVAL_SLUGS = ["heer", "mahtab", "zimal", "lamelia"] as const;

export default function NewArrivals({ products }: { products: Product[] }) {
  const arrivals = productsForHomepageSection(
    products,
    "new-arrivals",
    LEGACY_NEW_ARRIVAL_SLUGS,
  );

  if (arrivals.length === 0) return null;

  return (
    <section
      aria-labelledby="new-arrivals-heading"
      className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Link href="/collections" className="btn-outline shrink-0">
          Explore More
        </Link>
        <div className="ml-auto text-right">
          <div className="flex justify-end">
            <p className="eyebrow">Just in</p>
          </div>
          <h2
            id="new-arrivals-heading"
            className="mt-3 font-serif text-4xl italic leading-none text-ink sm:text-5xl"
          >
            New <span className="text-mauve-deep">Arrivals</span>
          </h2>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {arrivals.map((product, i) => (
          <ProductCard
            key={product.slug}
            product={product}
            priority={i < 4}
            showVideo
            infoStyle="inside"
          />
        ))}
      </div>
    </section>
  );
}
