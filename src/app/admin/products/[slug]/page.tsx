import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/server/admin";
import { getCatalog } from "@/lib/catalog";
import ProductForm from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const auth = await getSessionUser();
  if (!auth) redirect("/admin");
  if (!hasPermission(auth.user, "products.manage")) redirect("/admin");

  const { slug } = await params;
  const catalog = getCatalog();
  const [product, collections] = await Promise.all([
    catalog.getProduct(slug, { includeUnpublished: true }),
    catalog.listCollections(),
  ]);
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="text-xs uppercase tracking-[0.2em] text-mauve-deep hover:underline"
        >
          ← All products
        </Link>
        <h1 className="mt-3 font-serif text-3xl text-ink sm:text-4xl">
          Edit · {product.name}
        </h1>
      </div>
      <ProductForm product={product} collections={collections} />
    </div>
  );
}
