import { describe, expect, it } from "vitest";
import {
  addToCart,
  cartTotals,
  makeKey,
  parseStored,
  removeItem,
  setQty,
  updateItem,
  type CartItem,
} from "@/lib/cart-logic";

function line(overrides: Partial<CartItem> = {}): CartItem {
  return {
    key: makeKey("qurbat", "M", "Dark Green"),
    slug: "qurbat",
    name: "Qurbat E Qalb",
    coverImage: "/collection/qurbat1/dg-1.jpg",
    price: 19500,
    size: "M",
    color: "Dark Green",
    qty: 1,
    ...overrides,
  };
}

function newItem(overrides: Partial<Omit<CartItem, "key" | "qty">> = {}) {
  return {
    slug: "qurbat",
    name: "Qurbat E Qalb",
    coverImage: "/collection/qurbat1/dg-1.jpg",
    price: 19500,
    size: "M",
    color: "Dark Green",
    ...overrides,
  };
}

describe("cart — add products", () => {
  it("adds a product as a new line", () => {
    const items = addToCart([], newItem(), 1);
    expect(items).toHaveLength(1);
    expect(items[0].key).toBe(makeKey("qurbat", "M", "Dark Green"));
    expect(items[0].qty).toBe(1);
  });

  it("adds with a default quantity of 1", () => {
    const items = addToCart([], newItem());
    expect(items[0].qty).toBe(1);
  });

  it("merges identical variants and caps the quantity at 99", () => {
    let items = addToCart([], newItem(), 50);
    items = addToCart(items, newItem(), 60);
    expect(items).toHaveLength(1);
    expect(items[0].qty).toBe(99);
  });

  it("keeps different sizes and colours as separate lines", () => {
    let items = addToCart([], newItem(), 1);
    items = addToCart(items, newItem({ size: "S" }), 1);
    items = addToCart(items, newItem({ color: "Black" }), 1);
    expect(items).toHaveLength(3);
  });
});

describe("cart — remove products", () => {
  it("removes a line by key", () => {
    const a = line();
    const b = line({ size: "S", key: makeKey("qurbat", "S", "Dark Green") });
    const items = removeItem([a, b], a.key);
    expect(items).toHaveLength(1);
    expect(items[0].key).toBe(b.key);
  });

  it("ignores unknown keys", () => {
    const items = removeItem([line()], "does-not-exist");
    expect(items).toHaveLength(1);
  });
});

describe("cart — update quantities", () => {
  it("sets a new quantity on a line", () => {
    const items = setQty([line({ qty: 2 })], line().key, 7);
    expect(items[0].qty).toBe(7);
  });

  it("removes the line when the quantity drops to zero or below", () => {
    expect(setQty([line()], line().key, 0)).toHaveLength(0);
    expect(setQty([line()], line().key, -3)).toHaveLength(0);
  });

  it("caps a single line at 99 units", () => {
    const items = setQty([line()], line().key, 500);
    expect(items[0].qty).toBe(99);
  });

  it("clamps invalid quantities in updateItem (1..99)", () => {
    let items = updateItem([line({ qty: 2 })], line().key, { qty: 0 });
    expect(items[0].qty).toBe(1);
    items = updateItem([line({ qty: 2 })], line().key, { qty: 500 });
    expect(items[0].qty).toBe(99);
  });

  it("updates the variant and re-keys the line", () => {
    const items = updateItem([line()], line().key, { size: "L", qty: 3 });
    expect(items[0].key).toBe(makeKey("qurbat", "L", "Dark Green"));
    expect(items[0].size).toBe("L");
    expect(items[0].qty).toBe(3);
  });

  it("merges a variant edit into an existing identical line", () => {
    const other = line({
      size: "S",
      key: makeKey("qurbat", "S", "Dark Green"),
      qty: 4,
    });
    const items = updateItem([line({ qty: 2 }), other], line().key, {
      size: "S",
    });
    expect(items).toHaveLength(1);
    expect(items[0].qty).toBe(6);
    expect(items[0].key).toBe(makeKey("qurbat", "S", "Dark Green"));
  });

  it("records the custom colour request", () => {
    const items = updateItem([line()], line().key, {
      customRequest: "dusty rose with gold thread",
    });
    expect(items[0].customRequest).toBe("dusty rose with gold thread");
  });
});

describe("cart — persistence", () => {
  it("round-trips through stored JSON", () => {
    const items = [line({ qty: 2 }), line({ size: "S", key: makeKey("qurbat", "S", "Dark Green") })];
    const restored = parseStored(JSON.stringify(items));
    expect(restored).toEqual(items);
  });

  it("returns an empty cart for missing, corrupt or non-array data", () => {
    expect(parseStored(null)).toEqual([]);
    expect(parseStored("")).toEqual([]);
    expect(parseStored("{not json")).toEqual([]);
    expect(parseStored('{"items":1}')).toEqual([]);
    expect(parseStored('"a string"')).toEqual([]);
  });
});

describe("cart — totals", () => {
  it("counts units and sums the subtotal", () => {
    const items = [
      line({ qty: 2 }),
      line({ size: "S", key: makeKey("qurbat", "S", "Dark Green"), qty: 1, price: 1000 }),
    ];
    const { count, subtotal } = cartTotals(items);
    expect(count).toBe(3);
    expect(subtotal).toBe(2 * 19500 + 1000);
  });

  it("treats a missing price as zero", () => {
    const { subtotal } = cartTotals([line({ price: null, qty: 3 })]);
    expect(subtotal).toBe(0);
  });
});
