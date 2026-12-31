import { describe, expect, it } from "vitest";
import {
  collectionPriceRange,
  featuredCollections,
  LEGACY_FESTIVE_SLUGS,
  LEGACY_NEW_ARRIVAL_SLUGS,
  LEGACY_WINTER_SLUGS,
  productsForHomepageSection,
} from "@/lib/catalog/homepage";
import { collections, products } from "@/data/products";
import type { Product } from "@/lib/catalog/types";

function product(overrides: Partial<Product> & Pick<Product, "slug" | "name">): Product {
  return {
    collection: "Test Collection",
    collectionSlug: "test-collection",
    price: 1000,
    coverImage: "",
    images: [],
    video: null,
    description: "",
    sizes: ["M"],
    colors: ["Black"],
    stock: 1,
    featured: false,
    published: true,
    care: null,
    fabric: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("catalogue-driven homepage", () => {
  it("uses explicit homepage sections and preserves the current four product groups", () => {
    expect(
      productsForHomepageSection(products, "new-arrivals", LEGACY_NEW_ARRIVAL_SLUGS).map((p) => p.slug),
    ).toEqual(["heer", "mahtab", "zimal", "lamelia"]);
    expect(
      productsForHomepageSection(products, "festive", LEGACY_FESTIVE_SLUGS).map((p) => p.slug),
    ).toEqual(["deep-navy-blue", "pink", "teal-green", "yellow"]);
    expect(
      productsForHomepageSection(products, "winter", LEGACY_WINTER_SLUGS).map((p) => p.slug),
    ).toEqual(["yildiz", "makhmal", "mehr"]);
  });

  it("uses admin-selected featured collections and preserves the existing four", () => {
    expect(featuredCollections(collections).map((c) => c.slug)).toEqual([
      "siyaah",
      "dhanak",
      "jhilk",
      "gulnaar",
    ]);
  });

  it("calculates accurate collection price ranges and ignores unpublished/TBA products", () => {
    const list = [
      product({ slug: "one", name: "One", collectionSlug: "range", price: 5000 }),
      product({ slug: "two", name: "Two", collectionSlug: "range", price: 9000 }),
      product({ slug: "three", name: "Three", collectionSlug: "range", price: null }),
      product({ slug: "four", name: "Four", collectionSlug: "range", price: 1000, published: false }),
      product({ slug: "five", name: "Five", collectionSlug: "range", price: 0 }),
    ];
    expect(collectionPriceRange("range", list)).toEqual({ min: 5000, max: 9000 });
    expect(collectionPriceRange("missing", list)).toBeNull();
  });

  it("preserves the exact approved colours and compound options", () => {
    const bySlug = new Map(products.map((p) => [p.slug, p.colors]));
    expect(bySlug.get("carnation")).toEqual(["Cream Floral Print"]);
    expect(bySlug.get("tulip")).toEqual(["White Floral Print"]);
    expect(bySlug.get("xenia")).toEqual(["Ivory Floral Print"]);
    expect(bySlug.get("mahtab")).toEqual(["Sky Baby Blue"]);
    expect(bySlug.get("daisy-saree")).toEqual(["Silver Grey"]);
    expect(bySlug.get("mehr")).toEqual(["Navy Blue"]);
    expect(bySlug.get("zardkaari")).toEqual(["Vibrant Yellow"]);
    expect(bySlug.get("jhilk")).toEqual([
      "Ferozi (Light Blue)",
      "Light Pink",
      "Dark Blue",
      "Sea Blue",
      "Grey",
      "Yellow",
      "Red",
    ]);
    expect(bySlug.get("qurbat")).toEqual(["Dark Green", "Pink"]);
    expect(bySlug.get("lamelia")).toEqual([
      "Black",
      "Purple",
      "Red",
      "Light Mauve Pink",
      "Royal Blue",
      "Beige",
    ]);
    expect(bySlug.get("raqs")).toEqual(["Black & Beige"]);
    expect(bySlug.get("gul")).toEqual(["Black with Red Floral Print"]);
    expect(bySlug.get("heer")).toEqual(["Ivory Gold"]);
  });
});
