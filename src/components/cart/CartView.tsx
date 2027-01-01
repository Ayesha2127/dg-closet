"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { formatPrice } from "@/data/products";
import { useCart, type CartItem } from "@/lib/cart";
import { useStoreConfig } from "@/lib/use-store-config";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { useDialogFocus } from "@/components/use-dialog-focus";
import type { InventoryMode, Product, ProductVariant } from "@/lib/catalog/types";
import {
  availableVariantStock,
  isVariantAvailable,
} from "@/lib/catalog/variants";

type VariantOptions = {
  sizes: string[];
  colors: string[];
  stock?: number;
  inventoryMode?: InventoryMode;
  variants?: ProductVariant[];
  collectionOutOfStock?: boolean;
};

export default function CartView({
  covers,
  options,
}: {
  /** slug → current coverImage from the live catalog (fixes stale carts). */
  covers?: Record<string, string>;
  /** slug → available sizes/colours for the edit-variant dialog. */
  options?: Record<string, VariantOptions>;
}) {
  const { items, subtotal, setQty, updateItem, remove } = useCart();
  const cfg = useStoreConfig();
  const confirm = useConfirm();
  const toast = useToast();

  const [editing, setEditing] = useState<CartItem | null>(null);
  const [editSize, setEditSize] = useState("");
  const [editColor, setEditColor] = useState("");
  const [editRequest, setEditRequest] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Keyboard parity for the edit dialog: focus in, Tab trapped,
  // Escape closes, focus restored to the trigger afterwards.
  useDialogFocus(Boolean(editing), {
    onClose: () => setEditing(null),
    containerRef: dialogRef,
  });

  const openEdit = (item: CartItem) => {
    setEditing(item);
    setEditSize(item.size);
    setEditColor(item.color);
    setEditRequest(item.customRequest ?? "");
    setEditError(null);
  };

  const saveEdit = () => {
    if (!editing) return;
    if (!editSize) {
      setEditError("Please select a size.");
      return;
    }
    const variant = options?.[editing.slug];
    if (variant && variant.colors.length > 0 && !editColor) {
      setEditError("Please select a colour.");
      return;
    }
    if (editingProduct && !isVariantAvailable(editingProduct, editSize, editColor)) {
      const available = availableVariantStock(editingProduct, editSize, editColor);
      setEditError(
        available > 0
          ? `Only ${available} available in the selected variant.`
          : "This size/colour combination is currently out of stock.",
      );
      return;
    }
    updateItem(editing.key, {
      size: editSize,
      color: editColor,
      customRequest: editRequest.trim().slice(0, 300),
    });
    setEditing(null);
  };

  const editingVariant = editing ? options?.[editing.slug] : undefined;
  const editingProduct: Product | null =
    editing && editingVariant
      ? {
          slug: editing.slug,
          name: editing.name,
          collection: "",
          collectionSlug: "",
          collectionOutOfStock: editingVariant.collectionOutOfStock ?? false,
          price: editing.price,
          coverImage: editing.coverImage,
          images: [],
          video: null,
          description: "",
          sizes: editingVariant.sizes,
          colors: editingVariant.colors,
          stock: editingVariant.stock ?? 0,
          inventoryMode: editingVariant.inventoryMode ?? "legacy",
          variants: editingVariant.variants ?? [],
          featured: false,
          published: true,
          care: null,
          fabric: null,
          createdAt: "",
          updatedAt: "",
        }
      : null;
  const editSizeAvailable = (size: string) => {
    if (!editingProduct) return true;
    return editingProduct.colors.length > 0
      ? editingProduct.colors.some((color) => isVariantAvailable(editingProduct, size, color))
      : isVariantAvailable(editingProduct, size, "");
  };
  const editColorAvailable = (color: string) => {
    if (!editingProduct) return true;
    return editSize
      ? isVariantAvailable(editingProduct, editSize, color)
      : editingProduct.sizes.some((size) => isVariantAvailable(editingProduct, size, color));
  };

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-sm border border-dashed border-mauve/60 bg-rose/40 px-6 py-16 text-center">
        <p className="font-serif text-2xl text-ink">Your cart is empty</p>
        <p className="mt-2 text-sm text-ink-soft">
          Pieces you add will appear here.
        </p>
        <Link href="/collections" className="btn-primary mt-7">
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-14">
      <div>
        <ul className="divide-y divide-ink/10 border-y border-ink/10">
          {items.map((item) => (
            <li key={item.key} className="flex gap-5 py-6">
              <Link
                href={`/products/${item.slug}`}
                className="relative aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-sm bg-ivory-deep sm:w-28"
              >
                {covers?.[item.slug] || item.coverImage ? (
                  <Image
                    src={covers?.[item.slug] || item.coverImage}
                    alt={item.name}
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center px-2 text-center font-serif text-sm text-taupe">
                    {item.name}
                  </span>
                )}
              </Link>

              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-serif text-lg text-ink transition-colors hover:text-mauve-deep"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-xs uppercase tracking-[0.15em] text-taupe">
                      Size {item.size} · Colour {item.color || "—"}
                    </p>
                    {item.customRequest && (
                      <p className="mt-1 text-xs leading-relaxed text-mauve-deep">
                        Custom colour request: {item.customRequest}
                      </p>
                    )}
                    <p className="mt-1 text-sm text-ink-soft">
                      {formatPrice(item.price)} each
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit size or colour of ${item.name}`}
                      className="text-xs uppercase tracking-[0.15em] text-taupe transition-colors hover:text-mauve-deep"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({
                          title: `Remove ${item.name}?`,
                          message:
                            "This piece will be taken out of your cart. You can add it again at any time.",
                          confirmLabel: "Remove",
                          destructive: true,
                        });
                        if (!ok) return;
                        remove(item.key);
                        toast.success(`${item.name} removed from your cart`);
                      }}
                      aria-label={`Remove ${item.name} from cart`}
                      className="text-xs uppercase tracking-[0.15em] text-taupe transition-colors hover:text-mauve-deep"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="inline-flex items-center overflow-hidden rounded-full border border-ink/20">
                    <button
                      type="button"
                      onClick={() => setQty(item.key, item.qty - 1)}
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="px-3 py-1.5 text-ink transition-colors hover:bg-rose"
                    >
                      −
                    </button>
                    <span className="min-w-8 text-center text-sm" aria-live="polite">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty(item.key, item.qty + 1)}
                      aria-label={`Increase quantity of ${item.name}`}
                      className="px-3 py-1.5 text-ink transition-colors hover:bg-rose"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-sm font-medium text-ink">
                    {formatPrice(
                      item.price === null ? null : item.price * item.qty,
                    )}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <Link href="/collections" className="link-underline mt-8 inline-block text-ink">
          Continue shopping
        </Link>
      </div>

      <aside className="h-fit rounded-sm border-2 border-mauve-deep bg-ivory-deep/60 p-6 lg:sticky lg:top-28">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-ink">
          Order summary
        </p>
        <span className="mt-2 block h-px w-8 bg-mauve" />

        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Subtotal</dt>
            <dd className="text-ink">{formatPrice(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Delivery · Karachi</dt>
            <dd className="text-taupe">{formatPrice(cfg.deliveryCharges.karachi)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Delivery · outside Karachi</dt>
            <dd className="text-taupe">{formatPrice(cfg.deliveryCharges.outsideKarachi)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-ink/10 pt-3">
            <dt className="font-medium text-ink">Total (before delivery)</dt>
            <dd className="font-medium text-ink">{formatPrice(subtotal)}</dd>
          </div>
        </dl>

        <p className="mt-3 text-xs leading-relaxed text-taupe">
          The delivery charge for your city is added at checkout — Karachi{" "}
          {formatPrice(cfg.deliveryCharges.karachi)}, outside Karachi{" "}
          {formatPrice(cfg.deliveryCharges.outsideKarachi)}.
        </p>

        <Link href="/checkout" className="btn-primary mt-6 block text-center">
          Proceed to checkout
        </Link>

        <p className="mt-4 text-center text-xs uppercase tracking-[0.18em] text-mauve-deep">
          Online payment only · No COD
        </p>
      </aside>

      {/* Edit variant dialog — change size/colour of a cart line. */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editing.name}`}
          onClick={() => setEditing(null)}
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="w-full max-w-sm rounded-[1.25rem] border border-mauve/40 bg-ivory p-6 shadow-soft"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-taupe">
                  Edit item
                </p>
                <h3 className="mt-1 font-serif text-xl leading-tight text-ink">
                  {editing.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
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
                {(editingVariant?.sizes ?? [editing.size]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setEditSize(s);
                      setEditError(null);
                    }}
                    disabled={!editSizeAvailable(s)}
                    aria-pressed={editSize === s}
                    className={`min-w-11 rounded-full border px-3.5 py-2 text-sm transition-colors ${
                      editSize === s
                        ? "border-ink bg-ink text-white"
                        : "border-mauve-deep/30 text-ink-soft hover:border-mauve-deep"
                    } disabled:cursor-not-allowed disabled:opacity-30`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>

            {(editingVariant?.colors.length ?? 0) > 0 && (
              <fieldset className="mt-4">
                <legend className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
                  Colour <span className="text-mauve-deep">*</span>
                </legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(editingVariant?.colors ?? []).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setEditColor(c);
                        setEditError(null);
                      }}
                      disabled={!editColorAvailable(c)}
                      aria-pressed={editColor === c}
                      className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                        editColor === c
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

            <div className="mt-4">
              <label
                htmlFor="custom-request"
                className="text-xs font-semibold uppercase tracking-[0.2em] text-ink"
              >
                Customised colour request{" "}
                <span className="font-normal text-taupe">(optional)</span>
              </label>
              <textarea
                id="custom-request"
                rows={2}
                maxLength={300}
                placeholder="e.g. dusty rose with gold thread"
                value={editRequest}
                onChange={(e) => setEditRequest(e.target.value)}
                className="input-field mt-2 w-full resize-none"
              />
              <p className="mt-1 text-[11px] text-taupe">
                DG Closet will confirm if this colour can be arranged.
              </p>
            </div>

            <div aria-live="polite" className="mt-4 min-h-5">
              {editError && (
                <p className="text-sm text-[#a4433f]">{editError}</p>
              )}
            </div>

            <div className="mt-2 flex gap-3">
              <button type="button" onClick={saveEdit} className="btn-primary flex-1">
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="btn-outline flex-1"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
