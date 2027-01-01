import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { getCatalog } from "@/lib/catalog";
import type { ProductInput } from "@/lib/catalog/types";
import { isProductAvailable } from "@/lib/catalog/variants";
import { validateOrderInput, type OrderInput } from "@/lib/orders";

function productInput(
  name: string,
  collectionSlug: string,
  overrides: Partial<ProductInput> = {},
): ProductInput {
  return {
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    collectionSlug,
    price: 1000,
    description: "Original description",
    sizes: ["S", "M"],
    colors: ["Black"],
    stock: 3,
    featured: false,
    published: true,
    images: ["/collection/example.jpg"],
    video: "/collection/example.mp4",
    care: "Original care",
    fabric: "Original fabric",
    ...overrides,
  };
}

describe("collection and product administration", () => {
  beforeEach(() => {
    fs.rmSync(path.join(process.cwd(), "data", "catalog.json"), { force: true });
  });

  it("creates a collection with an editable valid slug and prevents duplicates", async () => {
    const catalog = getCatalog();
    const created = await catalog.createCollection({ name: "Evening Edit" });
    expect(created.slug).toBe("evening-edit");
    await expect(catalog.createCollection({ name: "evening edit" })).rejects.toMatchObject({
      code: "duplicate_collection_name",
      status: 409,
    });
    await expect(
      catalog.createCollection({ name: "Different Name", slug: "evening-edit" }),
    ).rejects.toMatchObject({ code: "duplicate_collection_slug", status: 409 });
  });

  it("rejects a non-Latin collection name without a valid editable slug", async () => {
    const catalog = getCatalog();
    await expect(catalog.createCollection({ name: "شادی کلیکشن" })).rejects.toMatchObject({
      code: "invalid_slug",
    });
    const created = await catalog.createCollection({
      name: "شادی کلیکشن",
      slug: "shaadi-collection",
    });
    expect(created.slug).toBe("shaadi-collection");
  });

  it("renames and edits a collection slug while keeping products and old references coherent", async () => {
    const catalog = getCatalog();
    const collection = await catalog.createCollection({ name: "Seasonal Edit" });
    await catalog.createProduct(productInput("Seasonal Piece", collection.slug));
    const updated = await catalog.updateCollection(collection.slug, {
      name: "Occasion Edit",
      slug: "occasion-edit",
    });
    expect(updated?.slug).toBe("occasion-edit");
    expect(updated?.legacySlugs).toContain("seasonal-edit");
    const products = await catalog.listProducts({ includeUnpublished: true });
    expect(products.find((p) => p.name === "Seasonal Piece")).toMatchObject({
      collection: "Occasion Edit",
      collectionSlug: "occasion-edit",
    });
  });

  it("protects collections that still contain products and deletes only empty collections", async () => {
    const catalog = getCatalog();
    const collection = await catalog.createCollection({ name: "Protected Edit" });
    const product = await catalog.createProduct(productInput("Protected Piece", collection.slug));
    await expect(catalog.deleteCollection(collection.slug)).rejects.toMatchObject({
      code: "collection_in_use",
      status: 409,
      details: { count: 1 },
    });
    await catalog.updateProduct(product.slug, { collectionSlug: "qurbat" });
    expect(await catalog.deleteCollection(collection.slug)).toBe(true);
  });

  it("generates unique SKUs and rejects duplicate manual SKUs", async () => {
    const catalog = getCatalog();
    const first = await catalog.createProduct(productInput("SKU One", "qurbat"));
    const second = await catalog.createProduct(productInput("SKU Two", "qurbat"));
    expect(first.sku).toMatch(/^DG-[A-F0-9]{8}$/);
    expect(second.sku).toMatch(/^DG-[A-F0-9]{8}$/);
    expect(first.sku).not.toBe(second.sku);
    await expect(
      catalog.createProduct(productInput("SKU Duplicate", "qurbat", { sku: first.sku })),
    ).rejects.toMatchObject({ code: "duplicate_sku", status: 409 });
  });

  it("preserves omitted fields during a partial product update", async () => {
    const catalog = getCatalog();
    const created = await catalog.createProduct(productInput("Partial Piece", "qurbat"));
    const updated = await catalog.updateProduct(created.slug, { name: "Renamed Piece" });
    expect(updated).toMatchObject({
      name: "Renamed Piece",
      slug: created.slug,
      price: 1000,
      stock: 3,
      colors: ["Black"],
      images: ["/collection/example.jpg"],
      video: "/collection/example.mp4",
      care: "Original care",
      fabric: "Original fabric",
      description: "Original description",
    });
  });

  it("persists an edited product slug and resolves the previous slug safely", async () => {
    const catalog = getCatalog();
    const created = await catalog.createProduct(
      productInput("Old Piece", "qurbat", { slug: "old-piece" }),
    );
    const updated = await catalog.updateProduct(created.slug, { slug: "new-piece" });
    expect(updated?.slug).toBe("new-piece");
    expect(updated?.legacySlugs).toContain("old-piece");
    const resolved = await catalog.getProduct("old-piece");
    expect(resolved?.slug).toBe("new-piece");
    expect(resolved?.name).toBe("Old Piece");
  });

  it("allows zero-priced TBA products but rejects negative prices", async () => {
    const catalog = getCatalog();
    const free = await catalog.createProduct(productInput("Free Piece", "qurbat", { price: 0 }));
    expect(free.price).toBe(0);
    await expect(
      catalog.createProduct(productInput("Negative Piece", "qurbat", { price: -1 })),
    ).rejects.toMatchObject({ code: "invalid_product" });
  });

  it("requires complete explicit quantities before activating variant inventory", async () => {
    const catalog = getCatalog();
    await expect(
      catalog.createProduct(
        productInput("Incomplete Variant", "qurbat", {
          sizes: ["S", "M"],
          colors: ["Black"],
          inventoryMode: "variant",
          variants: [{ size: "S", color: "Black", stock: 2 }],
        }),
      ),
    ).rejects.toMatchObject({ code: "invalid_product" });

    const created = await catalog.createProduct(
      productInput("Complete Variant", "qurbat", {
        sizes: ["S", "M"],
        colors: ["Black"],
        inventoryMode: "variant",
        variants: [
          { size: "S", color: "Black", stock: 2 },
          { size: "M", color: "Black", stock: 3 },
        ],
      }),
    );
    expect(created.inventoryMode).toBe("variant");
    expect(created.stock).toBe(5);
    expect(created.variants).toHaveLength(2);
    expect(created.variants?.every((variant) => variant.id.startsWith("dgv-"))).toBe(true);
  });

  it("marks a collection out of stock without changing product stock and blocks checkout", async () => {
    const catalog = getCatalog();
    const collection = await catalog.createCollection({ name: "Seasonal Closed" });
    const product = await catalog.createProduct(
      productInput("Seasonal Closed Piece", collection.slug, { stock: 4 }),
    );
    expect(isProductAvailable(product)).toBe(true);

    await catalog.updateCollection(collection.slug, { outOfStock: true });
    const closed = await catalog.getProduct(product.slug);
    expect(closed?.stock).toBe(4);
    expect(isProductAvailable(closed!)).toBe(false);
    const order: OrderInput = {
      idempotencyKey: "collection-out-of-stock",
      fullName: "Test Customer",
      email: "customer@example.com",
      phone: "+92 300 1234567",
      address: "Test address, Karachi",
      city: "Karachi",
      paymentMethod: "bank",
      items: [{ slug: product.slug, size: "M", color: "Black", qty: 1 }],
      proof: new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], "proof.png", {
        type: "image/png",
      }),
    };
    expect(await validateOrderInput(order)).toContain("Not enough stock");

    await catalog.updateCollection(collection.slug, { outOfStock: false });
    const reopened = await catalog.getProduct(product.slug);
    expect(reopened?.stock).toBe(4);
    expect(isProductAvailable(reopened!)).toBe(true);
  });
});
