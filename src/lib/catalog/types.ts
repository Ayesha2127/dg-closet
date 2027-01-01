/** Catalog content model — shared by the JSON store and optional Sanity. */

export type HomepageSection = "new-arrivals" | "festive" | "winter";
export type InventoryMode = "legacy" | "variant";

export type ProductVariant = {
  id: string;
  size: string;
  color: string;
  stock: number | null;
};

export type Product = {
  slug: string;
  name: string;
  sku?: string | null;
  legacySlugs?: string[];
  homepageSection?: HomepageSection | null;
  inventoryMode?: InventoryMode;
  variants?: ProductVariant[];
  collection: string;
  collectionSlug: string;
  collectionOutOfStock?: boolean;
  /** Price in PKR. null = not set yet (never invented). */
  price: number | null;
  coverImage: string;
  coverPos?: string | null;
  images: string[];
  video: string | null;
  description: string;
  sizes: string[];
  colors: string[];
  stock: number;
  featured: boolean;
  published: boolean;
  care: string | null;
  fabric: string | null;
  sizeChart?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Collection = {
  slug: string;
  name: string;
  legacySlugs?: string[];
  homeFeatured?: boolean;
  outOfStock?: boolean;
  coverImage: string;
  coverVideo?: string | null;
  description: string | null;
};

export type ProductInput = {
  name: string;
  slug?: string;
  sku?: string | null;
  homepageSection?: HomepageSection | null;
  inventoryMode?: InventoryMode;
  variants?: Array<{
    id?: string;
    size: string;
    color: string;
    stock: number | null;
  }>;
  collectionSlug: string;
  collectionName?: string;
  collectionOutOfStock?: boolean;
  price: number | null;
  description: string;
  sizes: string[];
  colors: string[];
  stock: number;
  featured: boolean;
  published: boolean;
  images: string[];
  video: string | null;
  coverPos?: string | null;
  care: string | null;
  fabric: string | null;
  sizeChart?: string | null;
};

export type CollectionInput = {
  name: string;
  slug?: string;
  homeFeatured?: boolean;
  outOfStock?: boolean;
  coverImage?: string;
  coverVideo?: string | null;
  description?: string | null;
};

export type CollectionPatch = {
  name?: string;
  slug?: string;
  homeFeatured?: boolean;
  outOfStock?: boolean;
  coverImage?: string;
  coverVideo?: string | null;
  description?: string | null;
};

export type CatalogListOptions = { includeUnpublished?: boolean };

export type Catalog = {
  listProducts(options?: CatalogListOptions): Promise<Product[]>;
  getProduct(
    slug: string,
    options?: CatalogListOptions,
  ): Promise<Product | null>;
  listCollections(): Promise<Collection[]>;
  createProduct(input: ProductInput): Promise<Product>;
  updateProduct(
    slug: string,
    input: Partial<ProductInput>,
  ): Promise<Product | null>;
  deleteProduct(slug: string): Promise<boolean>;
  createCollection(input: CollectionInput): Promise<Collection>;
  updateCollection(
    slug: string,
    input: CollectionPatch,
  ): Promise<Collection | null>;
  deleteCollection(slug: string): Promise<boolean>;
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function isValidCatalogSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 60;
}

export function normalizeSku(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidSku(value: string): boolean {
  return /^[A-Z0-9][A-Z0-9._-]{1,39}$/.test(value);
}

export function generateSku(): string {
  const random = crypto.getRandomValues(new Uint8Array(4));
  const suffix = Array.from(random, (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `DG-${suffix}`;
}

export function isVideoSrc(src: string): boolean {
  return /\.(mp4|webm|mov)$/i.test(src);
}
