import type { Metadata } from "next";
import { getPublicProducts } from "@/lib/server/public-data";
import WishlistView from "@/components/WishlistView";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Pieces you saved at DG Closet.",
};

export const revalidate = 60;

export default async function WishlistPage() {
  const products = await getPublicProducts();
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-14 sm:px-8">
      <p className="eyebrow">Saved for later</p>
      <h1 className="mt-3 font-serif text-4xl text-ink sm:text-5xl">Wishlist</h1>
      <WishlistView products={products} />
    </div>
  );
}
