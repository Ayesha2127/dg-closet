import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/server/admin";
import { getCatalog } from "@/lib/catalog";
import ProductForm from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const auth = await getSessionUser();
  if (!auth) redirect("/admin");
  if (!hasPermission(auth.user, "products.manage")) redirect("/admin");

  const collections = await getCatalog().listCollections();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="text-xs uppercase tracking-[0.2em] text-mauve-deep hover:underline"
        >
          ← All products
        </Link>
        <h1 className="mt-3 font-serif text-3xl text-ink sm:text-4xl">Add product</h1>
      </div>
      <ProductForm collections={collections} />
    </div>
  );
}
