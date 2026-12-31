/**
 * Pure cart operations — the single source of truth for cart behaviour,
 * shared by the React cart provider and the test suite. No React, no
 * storage access: every function takes a list and returns the next list.
 */

import { variantIdFor } from "@/lib/catalog/variants";

export type CartItem = {
  key: string;
  slug: string;
  name: string;
  coverImage: string;
  price: number | null;
  size: string;
  color: string;
  variantId?: string;
  qty: number;
  /** Optional customer request for a customised colour. */
  customRequest?: string;
};

export const MAX_LINE_QTY = 99;
export const STORAGE_KEY = "dg-cart-v1";

function cartVariantId(slug: string, size: string, color: string): string {
  return variantIdFor(slug, size, color);
}

export function makeKey(slug: string, size: string, color: string): string {
  return `${slug}::${size}::${color}`;
}

/** Parse persisted cart JSON — tolerates corruption and wrong shapes. */
export function parseStored(raw: string | null): CartItem[] {
  try {
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

/** Add a line (qty defaults to 1); identical variants merge, capped at 99. */
export function addToCart(
  items: CartItem[],
  item: Omit<CartItem, "key" | "qty">,
  qty = 1,
): CartItem[] {
  const key = makeKey(item.slug, item.size, item.color);
  const existing = items.find((i) => i.key === key);
  if (existing) {
    return items.map((i) =>
      i.key === key
        ? { ...i, qty: Math.min(i.qty + qty, MAX_LINE_QTY) }
        : i,
    );
  }
  return [...items, { ...item, key, qty }];
}

/** Set a line's quantity. Non-positive quantities remove the line. */
export function setQty(items: CartItem[], key: string, qty: number): CartItem[] {
  return qty <= 0
    ? items.filter((i) => i.key !== key)
    : items.map((i) =>
        i.key === key ? { ...i, qty: Math.min(qty, MAX_LINE_QTY) } : i,
      );
}

/** Edit a line's variant/qty; edited lines merge into an identical line. */
export function updateItem(
  items: CartItem[],
  key: string,
  updates: {
    size?: string;
    color?: string;
    qty?: number;
    customRequest?: string;
  },
): CartItem[] {
  const target = items.find((i) => i.key === key);
  if (!target) return items;

  const size = updates.size ?? target.size;
  const color = updates.color ?? target.color;
  const qty = Math.min(Math.max(updates.qty ?? target.qty, 1), MAX_LINE_QTY);
  const customRequest =
    updates.customRequest !== undefined
      ? updates.customRequest
      : target.customRequest;
  const newKey = makeKey(target.slug, size, color);

  // The edited variant may already exist as another line — merge them.
  if (newKey !== key) {
    const existing = items.find((i) => i.key === newKey);
    if (existing) {
      return items
        .filter((i) => i.key !== key && i.key !== newKey)
        .concat({
          ...existing,
          size,
          color,
          variantId: cartVariantId(target.slug, size, color),
          qty: Math.min(existing.qty + qty, MAX_LINE_QTY),
          customRequest: customRequest || existing.customRequest,
        });
    }
  }

  return items.map((i) =>
    i.key === key
      ? { ...i, size, color, variantId: cartVariantId(target.slug, size, color), qty, key: newKey, customRequest }
      : i,
  );
}

export function removeItem(items: CartItem[], key: string): CartItem[] {
  return items.filter((i) => i.key !== key);
}

export function cartTotals(items: CartItem[]): {
  count: number;
  subtotal: number;
} {
  const count = items.reduce((n, i) => n + i.qty, 0);
  const subtotal = items.reduce(
    (sum, i) => sum + (i.price ?? 0) * i.qty,
    0,
  );
  return { count, subtotal };
}
