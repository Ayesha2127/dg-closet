import Link from "next/link";
import { redirect } from "next/navigation";
import Image from "next/image";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/server/admin";
import { getCatalog } from "@/lib/catalog";
import { formatPrice } from "@/data/products";
import ProductDeleteButton from "@/components/admin/ProductDeleteButton";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const auth = await getSessionUser();
  if (!auth) redirect("/admin");
  if (!hasPermission(auth.user, "products.manage")) redirect("/admin");

  const catalog = getCatalog();
  const [products, collections] = await Promise.all([
    catalog.listProducts({ includeUnpublished: true }),
    catalog.listCollections(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h1 className="mt-3 font-serif text-3xl text-ink sm:text-4xl">Products</h1>
          <p className="mt-2 text-sm text-ink-soft">
            {products.length} product{products.length === 1 ? "" : "s"} ·{" "}
            {collections.length} collection{collections.length === 1 ? "" : "s"}
          </p>
        </div>
        <Link href="/admin/products/new" className="btn-primary">
          Add product
        </Link>
      </div>

      <section className="rounded-sm border border-ink/10 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-ink">Collections</h2>
            <p className="mt-1 text-sm text-ink-soft">
              {collections.length} collection{collections.length === 1 ? "" : "s"} · create and edit collections in the dedicated section.
            </p>
          </div>
          <Link href="/admin/collections" className="btn-outline">
            Manage collections
          </Link>
        </div>
      </section>

      {products.length === 0 ? (
        <div className="rounded-sm border border-dashed border-mauve/60 bg-rose/40 px-6 py-14 text-center">
          <p className="font-serif text-2xl text-ink">No products yet</p>
          <Link href="/admin/products/new" className="btn-primary mt-6 inline-block">
            Add your first product
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-ink/10 overflow-hidden rounded-sm border border-ink/10 bg-white">
          {products.map((p) => (
            <li key={p.slug} className="flex items-center gap-4 px-4 py-3.5">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-sm bg-ivory-deep">
                {p.coverImage ? (
                  <Image
                    src={p.coverImage}
                    alt={p.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center text-[10px] text-taupe">
                    no img
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{p.name}</p>
                <p className="truncate text-xs uppercase tracking-[0.12em] text-taupe">
                  {p.collection || "no collection"} · {p.sizes.join(", ") || "no sizes"} ·{" "}
                  {p.colors.length} colour{p.colors.length === 1 ? "" : "s"}
                  {p.sku ? ` · ${p.sku}` : ""}
                </p>
              </div>

              <div className="hidden shrink-0 gap-2 sm:flex">
                {!p.published && (
                  <span className="rounded-full border border-chocolate/40 bg-ivory-deep px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-ink-soft">
                    draft
                  </span>
                )}
                {p.featured && (
                  <span className="rounded-full bg-rose px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-mauve-deep">
                    featured
                  </span>
                )}
                {p.stock === 0 && (
                  <span className="rounded-full bg-[#a4433f]/10 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#a4433f]">
                    sold out
                  </span>
                )}
              </div>

              <p className="hidden shrink-0 text-sm text-ink-soft sm:block">
                {formatPrice(p.price)}
              </p>
              <p className="shrink-0 text-xs text-taupe">×{p.stock}</p>

              <div className="flex shrink-0 items-center gap-4">
                <Link
                  href={`/admin/products/${p.slug}`}
                  className="text-xs uppercase tracking-[0.15em] text-mauve-deep hover:underline"
                >
                  Edit
                </Link>
                <ProductDeleteButton slug={p.slug} name={p.name} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
