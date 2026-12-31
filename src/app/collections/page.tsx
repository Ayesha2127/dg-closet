import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ShopClient from "@/components/shop/ShopClient";
import { getPublicCollections, getPublicProducts } from "@/lib/server/public-data";

export const metadata: Metadata = {
  title: "Collections",
  description: "Browse every collection and piece in the DG Closet store.",
  alternates: { canonical: "/collections" },
  openGraph: {
    title: "Collections · DG Closet",
    description: "Browse every collection and piece in the DG Closet store.",
  },
};

export const revalidate = 60;

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string }>;
}) {
  const { collection } = await searchParams;
  const [products, collections] = await Promise.all([
    getPublicProducts(),
    getPublicCollections(),
  ]);

  const requestedCollection = collection
    ? collections.find(
        (c) => c.slug === collection || Boolean(c.legacySlugs?.includes(collection)),
      )
    : undefined;
  if (collection && requestedCollection && requestedCollection.slug !== collection) {
    redirect(`/collections?collection=${requestedCollection.slug}`);
  }
  const valid = requestedCollection?.slug;

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-14 sm:px-8">
      <p className="eyebrow">DG Closet</p>
        <h1 className="mt-3 font-serif text-4xl italic leading-none tracking-tight text-chocolate sm:text-5xl">
        Collections
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
        Every piece, filtered by collection. Availability reflects live stock.
      </p>

      <div className="mt-10">
        <ShopClient
          products={products}
          collections={collections}
          initialCollection={valid}
        />
      </div>
    </div>
  );
}
