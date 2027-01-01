import type { Metadata } from "next";
import CartView from "@/components/cart/CartView";
import { getPublicProducts } from "@/lib/server/public-data";

export const metadata: Metadata = {
  title: "Your cart",
};

export const revalidate = 60;

export default async function CartPage() {
  const products = await getPublicProducts();
  const covers = Object.fromEntries(
    products.map((p) => [p.slug, p.coverImage]),
  );
  const options = Object.fromEntries(
    products.map((p) => [
      p.slug,
      {
        sizes: p.sizes,
        colors: p.colors,
        stock: p.stock,
        inventoryMode: p.inventoryMode ?? "legacy",
        variants: p.variants ?? [],
        collectionOutOfStock: p.collectionOutOfStock ?? false,
      },
    ]),
  );

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-14 sm:px-8">
      <p className="eyebrow">DG Closet</p>
      <h1 className="mt-3 font-serif text-4xl text-ink sm:text-5xl">Your cart</h1>
      <CartView covers={covers} options={options} />
    </div>
  );
}
