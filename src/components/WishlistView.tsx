"use client";

import Link from "next/link";
import { useWishlist } from "@/lib/wishlist";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/catalog/types";

export default function WishlistView({ products }: { products: Product[] }) {
  const { slugs, ready } = useWishlist();

  if (!ready) {
    return <div className="mt-16 min-h-40" aria-hidden="true" />;
  }

  const saved = products.filter((p) => slugs.includes(p.slug));

  if (saved.length === 0) {
    return (
      <div className="mt-12 rounded-sm border border-dashed border-mauve/60 bg-rose/40 px-6 py-16 text-center">
        <p className="font-serif text-2xl text-ink">
          Nothing saved yet
        </p>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
          Tap the heart on any piece to keep it here — your wishlist lives on
          this device, so it will still be here next time you visit.
        </p>
        <Link href="/collections" className="btn-primary mt-7 inline-block">
          Browse the store
        </Link>
      </div>
    );
  }

  return (
    <>
      <h2 className="sr-only">Saved items</h2>
      <p className="mt-4 text-sm text-ink-soft">
        {saved.length} piece{saved.length === 1 ? "" : "s"} saved on this device.
      </p>
      <div className="mt-9 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {saved.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>
    </>
  );
}
