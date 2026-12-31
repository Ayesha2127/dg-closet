import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/catalog/types";
import {
  LEGACY_FESTIVE_SLUGS,
  productsForHomepageSection,
} from "@/lib/catalog/homepage";

/** The four Festive Edit pieces shown in the home showcase. */
export const FESTIVE_SLUGS = [
  "deep-navy-blue",
  "pink",
  "teal-green",
  "yellow",
] as const;

export default function FestiveCollection({ products }: { products: Product[] }) {
  const festive = productsForHomepageSection(products, "festive", LEGACY_FESTIVE_SLUGS);

  if (festive.length === 0) return null;

  return (
    <section aria-labelledby="festive-collection-heading" className="bg-gradient-to-b from-rose/50 via-rose/20 to-ivory">
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Season edit</p>
            <h2
              id="festive-collection-heading"
              className="mt-3 font-serif text-4xl text-chocolate sm:text-5xl"
            >
              Festive Collection
            </h2>
          </div>
          <Link
            href="/collections?collection=festive-edit"
            className="btn-outline shrink-0"
          >
            Explore More
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {festive.map((product, i) => (
            <ProductCard
              key={product.slug}
              product={product}
              priority={i < 4}
              showVideo
              infoStyle="inside"
              uppercaseName
              href="/collections?collection=festive-edit"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
