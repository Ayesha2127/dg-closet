import type { Metadata } from "next";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Checkout",
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const products = await getCatalog().listProducts();
  const covers = Object.fromEntries(
    products.map((p) => [p.slug, p.coverImage]),
  );

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-14 sm:px-8">
      <p className="eyebrow">Secure checkout</p>
      <h1 className="mt-3 font-serif text-4xl text-ink sm:text-5xl">Checkout</h1>
      <CheckoutForm covers={covers} />
    </div>
  );
}
