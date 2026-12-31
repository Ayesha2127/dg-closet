import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ProductGallery from "@/components/product/ProductGallery";
import PurchasePanel from "@/components/product/PurchasePanel";
import ProductCard from "@/components/ProductCard";
import { isVideoSrc, type Product } from "@/lib/catalog";
import { getPublicProduct, getPublicProducts } from "@/lib/server/public-data";
import { absoluteMediaUrl, metaDescription, serialiseJsonLd, siteUrl } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProduct(slug);
  if (!product) return { title: "Product" };
  return {
    title: product.name,
    description: metaDescription(
      `${product.name} — ${product.description}`.replace(/\n+/g, " "),
    ),
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${product.name} · DG Closet`,
      description: metaDescription(product.description.replace(/\n+/g, " ")),
      images: product.images
        .filter((src) => !isVideoSrc(src))
        .slice(0, 1)
        .map((src) => ({ url: absoluteMediaUrl(src), alt: product.name })),
    },
  };
}

/** Product structured data (schema.org/Product) for rich results. */
function productJsonLd(product: Product) {
  const images = product.images
    .filter((src) => !isVideoSrc(src))
    .map((src) => absoluteMediaUrl(src));

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: images,
    description: metaDescription(product.description.replace(/\n+/g, " "), 300),
    sku: product.slug,
    brand: { "@type": "Brand", name: "DG Closet" },
    ...(product.price !== null
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "PKR",
            price: product.price,
            url: siteUrl(`/products/${product.slug}`),
            availability:
              product.stock > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
          },
        }
      : {}),
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getPublicProduct(slug);
  if (!product) notFound();
  if (product.slug !== slug) redirect(`/products/${product.slug}`);

  const all = await getPublicProducts();
  const related = all
    .filter((p) => p.slug !== product.slug && p.featured)
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-10 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serialiseJsonLd(productJsonLd(product)) }}
      />
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-x-1 text-xs uppercase tracking-[0.2em] text-taupe"
      >
        <Link href="/" className="transition-colors hover:text-ink">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/collections" className="transition-colors hover:text-ink">Collections</Link>
        {product.collection.toLowerCase() !== product.name.toLowerCase() && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              href={`/collections?collection=${product.collectionSlug}`}
              className="transition-colors hover:text-ink"
            >
              {product.collection}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="text-ink-soft">{product.name}</span>
      </nav>

      <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery
          images={product.images}
          name={product.name}
          sizeChart={product.sizeChart}
        />

        <div className="lg:pt-4">
          <p className="eyebrow">{product.collection} collection</p>
          <h1 className="mt-4 font-serif text-4xl text-ink sm:text-5xl">
            {product.name}
          </h1>
          <PurchasePanel product={product} />
          {(product.fabric || product.care) && (
            <section className="mt-8 rounded-sm border border-mauve/40 bg-ivory-deep/50 p-5">
              <h2 className="font-serif text-xl text-ink">Product details</h2>
              <dl className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft">
                {product.fabric && (
                  <div>
                    <dt className="font-semibold text-ink">Fabric</dt>
                    <dd className="mt-1">{product.fabric}</dd>
                  </div>
                )}
                {product.care && (
                  <div>
                    <dt className="font-semibold text-ink">Care</dt>
                    <dd className="mt-1">{product.care}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-24 border-t border-ink/10 pt-14">
          <p className="eyebrow">You may also like</p>
          <h2 id="related-heading" className="mt-3 font-serif text-3xl text-ink sm:text-4xl">
            More to explore
          </h2>
          <div className="mt-9 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
