"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPrice, type Product } from "@/data/products";
import { useCart } from "@/lib/cart";
import { getSavedSize, setSavedSize } from "@/lib/saved-size";
import {
  availableVariantStock,
  isProductAvailable,
  isVariantAvailable,
  totalAvailableStock,
  variantIdFor,
} from "@/lib/catalog/variants";

export default function PurchasePanel({ product }: { product: Product }) {
  const router = useRouter();
  const { add } = useCart();

  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [remembered, setRemembered] = useState(false);

  useEffect(() => {
    const saved = getSavedSize(product.slug);
    if (saved && product.sizes.includes(saved)) {
      setSize(saved);
      setRemembered(true);
    }
  }, [product.slug, product.sizes]);

  const hasColors = product.colors.length > 0;
  const productAvailable = isProductAvailable(product);
  const selectedVariantReady = Boolean(size && (!hasColors || color));
  const selectedStock = selectedVariantReady
    ? availableVariantStock(product, size, color)
    : totalAvailableStock(product);
  const outOfStock = !productAvailable || (selectedVariantReady && selectedStock <= 0);
  const maxQty = Math.max(1, Math.min(selectedStock, 10));

  const sizeAvailable = (candidate: string) =>
    product.colors.length > 0
      ? product.colors.some((c) => isVariantAvailable(product, candidate, c))
      : isVariantAvailable(product, candidate, "");
  const colorAvailable = (candidate: string) =>
    size
      ? isVariantAvailable(product, size, candidate)
      : product.sizes.some((s) => isVariantAvailable(product, s, candidate));

  const pickSize = (s: string) => {
    setSize(s);
    setError(null);
    setSavedSize(product.slug, s);
    setRemembered(true);
  };

  const validate = (): string | null => {
    if (!productAvailable) return "This piece is currently out of stock.";
    if (!size) return "Please select a size.";
    if (hasColors && !color) return "Please select a colour.";
    if (qty < 1) return "Quantity must be at least 1.";
    if (!isVariantAvailable(product, size, color, qty)) {
      const available = availableVariantStock(product, size, color);
      return available > 0
        ? `Only ${available} available in the selected variant.`
        : "This size/colour combination is currently out of stock.";
    }
    return null;
  };

  const lineItem = {
    slug: product.slug,
    name: product.name,
    coverImage: product.coverImage,
    price: product.price,
    size,
    color,
    variantId: variantIdFor(product.slug, size, color),
  };

  const handleAdd = () => {
    const problem = validate();
    setError(problem);
    if (problem) return;
    add(lineItem, qty);
    setAdded(true);
    setError(null);
    window.setTimeout(() => setAdded(false), 2200);
  };

  const handleBuyNow = () => {
    const problem = validate();
    setError(problem);
    if (problem) return;
    add(lineItem, qty);
    router.push("/checkout");
  };

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-serif text-3xl text-ink">{formatPrice(product.price)}</p>
        <p
          className={`text-xs uppercase tracking-[0.2em] ${
            outOfStock ? "text-mauve-deep" : "text-taupe"
          }`}
        >
          {outOfStock
            ? "Out of stock"
            : `In stock · ${selectedStock} available`}
        </p>
      </div>

      <div className="mt-6 border-t border-ink/10 pt-6">
        {product.description
          .split(/\n{2,}/)
          .filter((para) => para.trim())
          .map((para, i) => (
            <p
              key={i}
              className={`whitespace-pre-line text-sm leading-relaxed text-ink-soft${
                i > 0 ? " mt-3" : ""
              }`}
            >
              {para.trim()}
            </p>
          ))}
      </div>

      <fieldset className="mt-7">
        <legend className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
          Size <span className="text-mauve-deep">*</span>
        </legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => pickSize(s)}
              disabled={!sizeAvailable(s)}
              aria-pressed={size === s}
              className={`min-w-11 rounded-full border px-3.5 py-2 text-sm transition-colors ${
                size === s
                  ? "border-ink bg-ink text-white"
                  : "border-mauve-deep/30 text-ink-soft hover:border-mauve-deep"
              } disabled:cursor-not-allowed disabled:opacity-30`}
            >
              {s}
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-[11px] uppercase tracking-[0.15em] text-taupe">
          {remembered && size
            ? `Size ${size} saved — we'll pre-select it next time`
            : "Your size will be remembered on this device"}
        </p>
      </fieldset>

      {hasColors && (
        <fieldset className="mt-6">
          <legend className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
            Colour <span className="text-mauve-deep">*</span>
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {product.colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setColor(c);
                    setError(null);
                  }}
                  disabled={!colorAvailable(c)}
                  aria-pressed={color === c}
                  className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                    color === c
                      ? "border-ink bg-ink text-white"
                      : "border-mauve-deep/30 text-ink-soft hover:border-mauve-deep"
                  } disabled:cursor-not-allowed disabled:opacity-30`}
                >
                {c}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-6">
        <span
          id="qty-label"
          className="block text-xs font-semibold uppercase tracking-[0.2em] text-ink"
        >
          Quantity
        </span>
        <div
          role="group"
          aria-labelledby="qty-label"
          className="mt-3 inline-flex items-center overflow-hidden rounded-full border border-mauve-deep/40"
        >
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            aria-label="Decrease quantity"
            className="px-4 py-2.5 text-ink transition-colors hover:bg-rose disabled:opacity-30"
          >
            −
          </button>
          <span
            id="qty-value"
            aria-live="polite"
            className="min-w-10 text-center text-sm text-ink"
          >
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
            disabled={qty >= maxQty}
            aria-label="Increase quantity"
            className="px-4 py-2.5 text-ink transition-colors hover:bg-rose disabled:opacity-30"
          >
            +
          </button>
        </div>
      </div>

      <div aria-live="polite" className="mt-5 min-h-5">
        {error && (
          <p className="text-sm text-[#a4433f]">{error}</p>
        )}
        {added && !error && (
          <p className="text-sm text-mauve-deep">
            Added to your cart — view it in the cart whenever you are ready.
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-4">
        <button
          type="button"
          onClick={handleAdd}
          disabled={outOfStock}
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          {outOfStock ? "Out of stock" : "Add to cart"}
        </button>
        <button
          type="button"
          onClick={handleBuyNow}
          disabled={outOfStock}
          className="btn-outline disabled:cursor-not-allowed disabled:opacity-40"
        >
          Buy now
        </button>
      </div>

      <p className="mt-6 rounded-sm border border-mauve/50 bg-rose/50 p-4 text-xs leading-relaxed text-ink-soft">
        Online payment only — cash on delivery is not available. Payment is
        confirmed by the DG Closet team after your receipt is reviewed.
      </p>
    </div>
  );
}