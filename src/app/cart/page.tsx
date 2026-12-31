import type { Metadata } from "next";
import CartView from "@/components/cart/CartView";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Your cart",
};

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const products = await getCatalog().listProducts();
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
