import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/server/admin";
import { getCatalog } from "@/lib/catalog";
import CollectionManager from "@/components/admin/CollectionManager";

export const dynamic = "force-dynamic";

export default async function AdminCollectionsPage() {
  const auth = await getSessionUser();
  if (!auth) redirect("/admin");
  if (!hasPermission(auth.user, "products.manage")) redirect("/admin");

  const catalog = getCatalog();
  const [products, collections] = await Promise.all([
    catalog.listProducts({ includeUnpublished: true }),
    catalog.listCollections(),
  ]);

  const productCounts: Record<string, number> = {};
  for (const product of products) {
    productCounts[product.collectionSlug] = (productCounts[product.collectionSlug] ?? 0) + 1;
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="text-xs uppercase tracking-[0.2em] text-mauve-deep hover:underline"
        >
          ← All products
        </Link>
        <h1 className="mt-3 font-serif text-3xl text-ink sm:text-4xl">Collections</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
          Create and manage collections here. Products are assigned to collections
          from the Add/Edit Product form.
        </p>
      </div>

      <CollectionManager collections={collections} productCounts={productCounts} />
    </div>
  );
}
