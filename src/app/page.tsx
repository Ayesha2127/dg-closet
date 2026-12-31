import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import NewArrivals from "@/components/home/NewArrivals";
import FeaturedCollections from "@/components/home/FeaturedCollections";
import FestiveCollection from "@/components/home/FestiveCollection";
import WinterCollection from "@/components/home/WinterCollection";
import HappyCustomers from "@/components/home/HappyCustomers";
import { getCatalog } from "@/lib/catalog";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "DG Closet — Premium Feminine Clothing" },
  description:
    "DG Closet is a feminine premium clothing brand. Discover refined, timeless pieces — festive formals, everyday essentials and new arrivals, delivered across Pakistan.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "DG Closet — Premium Feminine Clothing",
    description:
      "Refined, timeless pieces from DG Closet. Shop the collection online with secure payment across Pakistan.",
    url: siteUrl("/"),
    siteName: "DG Closet",
    type: "website",
  },
};

export default async function HomePage() {
  const catalog = getCatalog();
  const [products, collections] = await Promise.all([
    catalog.listProducts(),
    catalog.listCollections(),
  ]);

  return (
    <>
      <Hero />
      <FeaturedCollections collections={collections} products={products} />
      <NewArrivals products={products} />
      <FestiveCollection products={products} />
      <WinterCollection products={products} />
      <HappyCustomers />
    </>
  );
}
