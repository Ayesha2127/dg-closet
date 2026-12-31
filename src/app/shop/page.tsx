import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Shop",
  description: "Browse every DG Closet piece — the full catalogue now lives in Collections.",
  alternates: { canonical: "/collections" },
  // This route only redirects to /collections — never index the redirect itself.
  robots: { index: false, follow: true },
};

/** The shop has been merged into /collections — keep old links working. */
export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string }>;
}) {
  const { collection } = await searchParams;
  redirect(
    collection
      ? `/collections?collection=${encodeURIComponent(collection)}`
      : "/collections",
  );
}
