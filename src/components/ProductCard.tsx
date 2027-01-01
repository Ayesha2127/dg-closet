"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef } from "react";
import { formatPrice, type Product } from "@/data/products";
import { isVideoSrc } from "@/lib/catalog/types";
import { isProductAvailable } from "@/lib/catalog/variants";
import WishlistButton from "@/components/WishlistButton";
import QuickAddButton from "@/components/QuickAddButton";
import { usePrefersReducedMotion } from "@/components/use-prefers-reduced-motion";
import { useAutoplayInView } from "@/components/use-autoplay-in-view";

export default function ProductCard({
  product,
  priority = false,
  showVideo = false,
  href,
  infoStyle = "below",
  uppercaseName = false,
  nameCentered = false,
}: {
  product: Product;
  priority?: boolean;
  /** Play the product video on the card front (home showcases). */
  showVideo?: boolean;
  /** Override the link target (defaults to the product page). */
  href?: string;
  /** "inside" overlays the name and price on the card (homepage style). */
  infoStyle?: "below" | "inside";
  uppercaseName?: boolean;
  nameCentered?: boolean;
}) {
  const cardVideoRef = useRef<HTMLVideoElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const cardVideo = showVideo
    ? (product.video ??
      product.images.find((src) => isVideoSrc(src)) ??
      null)
    : null;
  useAutoplayInView(cardVideoRef, reducedMotion || !cardVideo);
  const linkHref = href ?? `/products/${product.slug}`;

  return (
    <div className="group relative">
      <Link
        href={linkHref}
        className="block focus-visible:outline-offset-4"
      >
        <div className="relative aspect-[3/4] overflow-hidden rounded-[1.25rem] border-2 border-mauve-deep bg-ivory-deep">
          {cardVideo ? (
            <video
              ref={cardVideoRef}
              src={cardVideo}
              poster={product.coverImage || undefined}
              muted
              loop
              playsInline
              preload="none"
              aria-label={product.name}
              style={{ objectPosition: product.coverPos || undefined }}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-soft group-hover:scale-[1.04]"
            />
          ) : product.coverImage ? (
            <Image
              src={product.coverImage}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              quality={65}
              priority={priority}
              style={{ objectPosition: product.coverPos || undefined }}
              className="object-cover transition-transform duration-700 ease-soft group-hover:scale-[1.04]"
            />
          ) : (
            <span className="flex h-full items-center justify-center font-serif text-xl text-taupe">
              {product.name}
            </span>
          )}

          {infoStyle === "inside" && (
            <>
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-chocolate/80 via-transparent to-transparent"
              />
              <span className="absolute left-3 top-3 rounded-full bg-ivory/85 px-3 py-1 text-xs font-medium text-ink shadow-soft">
                {formatPrice(product.price)}
              </span>
              <span className={`absolute inset-x-0 bottom-0 p-3.5 sm:p-5 ${nameCentered ? "text-center" : ""}`}>
                {!isProductAvailable(product) && (
                  <span className="mb-1 inline-block rounded-full bg-ink/70 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.18em] text-ivory">
                    Sold out
                  </span>
                )}
                <h3 className={`block break-words font-serif text-lg leading-tight text-ivory transition-colors group-hover:text-rose sm:text-2xl ${uppercaseName ? "uppercase" : ""} ${nameCentered ? "text-center" : ""}`}>
                  {product.name}
                </h3>
              </span>
            </>
          )}
        </div>

        {infoStyle === "below" && (
          <>
            <div className="mt-4 flex items-baseline justify-between gap-3">
              <h3 className="font-serif text-lg leading-tight text-ink transition-colors group-hover:text-mauve-deep">
                {product.name}
              </h3>
              <p className="shrink-0 text-sm text-ink-soft">{formatPrice(product.price)}</p>
            </div>
            {/* Collection label — hidden when it would just repeat the product name. */}
            {product.collection.toLowerCase() !== product.name.toLowerCase() && (
              <p className="mt-0.5 text-xs uppercase tracking-[0.18em] text-taupe">
                {product.collection}
              </p>
            )}
            {!isProductAvailable(product) && (
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-mauve-deep">
                Sold out
              </p>
            )}
          </>
        )}
      </Link>

      <div className="pointer-events-none absolute right-2 top-2 flex flex-col gap-2">
        <div className="pointer-events-auto">
          <WishlistButton slug={product.slug} />
        </div>
        <QuickAddButton product={product} />
      </div>
    </div>
  );
}
