"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatPrice, type Product } from "@/data/products";
import { useCart } from "@/lib/cart";
import { useDialogFocus } from "@/components/use-dialog-focus";
import {
  availableVariantStock,
  isProductAvailable,
  isVariantAvailable,
  variantIdFor,
} from "@/lib/catalog/variants";

/**
 * Circular quick-add button + size/colour picker dialog.
 * Shared by homepage product cards and featured collection cards —
 * one implementation, one cart action everywhere.
 */
export default function QuickAddButton({ product }: { product: Product }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickedSize, setPickedSize] = useState("");
  const [pickedColor, setPickedColor] = useState("");
  const [pickerError, setPickerError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Keyboard parity for the quick-add picker: focus in, Tab trapped,
  // Escape closes, focus restored to the trigger afterwards.
  useDialogFocus(pickerOpen, {
    onClose: () => setPickerOpen(false),
    containerRef: dialogRef,
  });

  const productAvailable = isProductAvailable(product);
  const sizeAvailable = (candidate: string) =>
    product.colors.length > 0
      ? product.colors.some((c) => isVariantAvailable(product, candidate, c))
      : isVariantAvailable(product, candidate, "");
  const colorAvailable = (candidate: string) =>
    pickedSize
      ? isVariantAvailable(product, pickedSize, candidate)
      : product.sizes.some((s) => isVariantAvailable(product, s, candidate));

  const openPicker = () => {
    if (!productAvailable) return;
    setPickedSize("");
    setPickedColor(product.colors[0] ?? "");
    setPickerError(null);
    setPickerOpen(true);
  };

  const confirmAdd = () => {
    if (!pickedSize) {
      setPickerError("Please select a size.");
      return;
    }
    if (product.colors.length > 0 && !pickedColor) {
      setPickerError("Please select a colour.");
      return;
    }
    if (!isVariantAvailable(product, pickedSize, pickedColor)) {
      const available = availableVariantStock(product, pickedSize, pickedColor);
      setPickerError(
        available > 0
          ? `Only ${available} available in the selected variant.`
          : "This size/colour combination is currently out of stock.",
      );
      return;
    }
    add({
      slug: product.slug,
      name: product.name,
      coverImage: product.coverImage,
      price: product.price,
      size: pickedSize,
      color: pickedColor,
      variantId: variantIdFor(product.slug, pickedSize, pickedColor),
    });
    setPickerOpen(false);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          openPicker();
        }}
        onMouseDown={(event) => event.stopPropagation()}
        disabled={!productAvailable}
        aria-label={
          added
            ? "Added to cart"
            : `Choose size and add ${product.name} to cart`
        }
        className={`pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/70 shadow-soft transition-all duration-300 ${
          added
            ? "bg-mauve-deep text-white"
            : "bg-ivory/90 text-ink hover:bg-mauve-deep hover:text-white"
        } disabled:cursor-not-allowed disabled:opacity-40`}
      >
        {added ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
        )}
      </button>

      {/* Size/colour picker — quick add never defaults a size. */}
      {pickerOpen && createPortal(
        <div
          className="pointer-events-auto fixed inset-0 z-[80] flex items-end justify-center bg-ink/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={`Choose options for ${product.name}`}
          onClick={() => setPickerOpen(false)}
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="pointer-events-auto w-full max-w-sm rounded-[1.25rem] border border-mauve/40 bg-ivory p-6 shadow-soft"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-taupe">
                  {product.collection}
                </p>
                <h3 className="mt-1 font-serif text-xl leading-tight text-ink">
                  {product.name}
                </h3>
                <p className="mt-1 text-sm text-ink-soft">
                  {formatPrice(product.price)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:border-mauve-deep hover:text-mauve-deep"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <fieldset className="mt-5">
              <legend className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
                Size <span className="text-mauve-deep">*</span>
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setPickedSize(s);
                      setPickerError(null);
                    }}
                    disabled={!sizeAvailable(s)}
                    aria-pressed={pickedSize === s}
                    className={`min-w-11 rounded-full border px-3.5 py-2 text-sm transition-colors ${
                      pickedSize === s
                        ? "border-ink bg-ink text-white"
                        : "border-mauve-deep/30 text-ink-soft hover:border-mauve-deep"
                    } disabled:cursor-not-allowed disabled:opacity-30`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>

            {product.colors.length > 0 && (
              <fieldset className="mt-4">
                <legend className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
                  Colour <span className="text-mauve-deep">*</span>
                </legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setPickedColor(c);
                        setPickerError(null);
                      }}
                      disabled={!colorAvailable(c)}
                      aria-pressed={pickedColor === c}
                      className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                        pickedColor === c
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

            <div aria-live="polite" className="mt-4 min-h-5">
              {pickerError && (
                <p className="text-sm text-[#a4433f]">{pickerError}</p>
              )}
            </div>

            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                confirmAdd();
              }}
              className="btn-primary mt-2 w-full"
            >
              Add to cart
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
