import type { Collection, HomepageSection, Product } from "./types";

export const LEGACY_FEATURED_COLLECTION_SLUGS = [
  "siyaah",
  "dhanak",
  "jhilk",
  "gulnaar",
] as const;

export const LEGACY_NEW_ARRIVAL_SLUGS = ["heer", "mahtab", "zimal", "lamelia"] as const;

export const LEGACY_FESTIVE_SLUGS = [
  "deep-navy-blue",
  "pink",
  "teal-green",
  "yellow",
] as const;

export const LEGACY_WINTER_SLUGS = ["yildiz", "makhmal", "mehr"] as const;

export function productsForHomepageSection(
  products: Product[],
  section: HomepageSection,
  fallbackSlugs: readonly string[],
  limit = 4,
): Product[] {
  const published = products.filter((p) => p.published);
  const managed = published.filter((p) => p.homepageSection === section);
  if (managed.length > 0) {
    const ordered = [
      ...fallbackSlugs
        .map((slug) => managed.find((p) => p.slug === slug))
        .filter((p): p is Product => Boolean(p)),
      ...managed.filter((p) => !fallbackSlugs.includes(p.slug)),
    ];
    return ordered.slice(0, limit);
  }
  return fallbackSlugs
    .map((slug) => published.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p))
    .slice(0, limit);
}

export function featuredCollections(collections: Collection[]): Collection[] {
  const managed = collections.filter((c) => c.homeFeatured);
  if (managed.length > 0) {
    return [
      ...LEGACY_FEATURED_COLLECTION_SLUGS.map((slug) =>
        managed.find((c) => c.slug === slug),
      ).filter((c): c is Collection => Boolean(c)),
      ...managed.filter(
        (c) => !LEGACY_FEATURED_COLLECTION_SLUGS.includes(c.slug as never),
      ),
    ];
  }
  return LEGACY_FEATURED_COLLECTION_SLUGS.map((slug) =>
    collections.find((c) => c.slug === slug),
  ).filter((c): c is Collection => Boolean(c));
}

export function collectionPriceRange(
  collectionSlug: string,
  products: Product[],
): { min: number; max: number } | null {
  const prices = products
    .filter(
      (p) =>
        p.published &&
        p.collectionSlug === collectionSlug &&
        typeof p.price === "number" &&
        Number.isFinite(p.price) &&
        p.price > 0,
    )
    .map((p) => p.price as number);
  if (prices.length === 0) return null;
  return { min: Math.min(...prices), max: Math.max(...prices) };
}
