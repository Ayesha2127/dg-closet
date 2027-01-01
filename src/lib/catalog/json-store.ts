import {
  collections as seedCollections,
  products as seedProducts,
} from "@/data/products";
import { readJson, updateJson } from "@/lib/server/store";
import { CatalogError } from "./errors";
import { mergeProductInput } from "./product-input";
import {
  generateSku,
  isValidCatalogSlug,
  isValidSku,
  isVideoSrc,
  normalizeSku,
  slugify,
  type Catalog,
  type CatalogListOptions,
  type Collection,
  type Product,
  type ProductInput,
  type ProductVariant,
} from "./types";
import { validateProductInput } from "./validate";
import { validVariantCombinations } from "./variants";

const FILE = "catalog.json";

type CatalogFile = { products: Product[]; collections: Collection[] };

function normalizeCatalog(parsed: Partial<CatalogFile>): CatalogFile {
  if (Array.isArray(parsed.products) && Array.isArray(parsed.collections)) {
    return parsed as CatalogFile;
  }
  if (process.env.NODE_ENV === "production") {
    throw new CatalogError(
      "catalog_unavailable",
      "Catalogue data is unavailable. Please contact the store administrator.",
      503,
    );
  }
  return {
    products: seedProducts.map((p) => ({ ...p })),
    collections: seedCollections.map((c) => ({ ...c })),
  };
}

async function read(): Promise<CatalogFile> {
  const parsed = await readJson<Partial<CatalogFile>>(FILE, {});
  if (Array.isArray(parsed.products) && Array.isArray(parsed.collections)) {
    return parsed as CatalogFile;
  }
  if (process.env.NODE_ENV === "production") {
    throw new CatalogError(
      "catalog_unavailable",
      "Catalogue data is unavailable. Please contact the store administrator.",
      503,
    );
  }
  return updateJson<Partial<CatalogFile>>(FILE, {}, (current) => {
    if (Array.isArray(current.products) && Array.isArray(current.collections)) {
      return current;
    }
    return {
      products: seedProducts.map((p) => ({ ...p })),
      collections: seedCollections.map((c) => ({ ...c })),
    };
  }).then((data) => normalizeCatalog(data));
}

async function updateCatalog(
  mutate: (data: CatalogFile) => CatalogFile | Promise<CatalogFile>,
): Promise<CatalogFile> {
  let updated: CatalogFile = { products: [], collections: [] };
  await updateJson<Partial<CatalogFile>>(FILE, {}, async (current) => {
    const data = normalizeCatalog(current);
    updated = await mutate(data);
    return updated;
  });
  return updated;
}

function visible(product: Product, options?: CatalogListOptions): boolean {
  return options?.includeUnpublished || product.published;
}

function findProduct(data: CatalogFile, slug: string): Product | undefined {
  return data.products.find(
    (p) => p.slug === slug || Boolean(p.legacySlugs?.includes(slug)),
  );
}

function findCollection(data: CatalogFile, slug: string): Collection | undefined {
  return data.collections.find(
    (c) => c.slug === slug || Boolean(c.legacySlugs?.includes(slug)),
  );
}

function duplicateProductSlug(data: CatalogFile, slug: string, exceptSlug?: string): boolean {
  return data.products.some(
    (p) =>
      p.slug !== exceptSlug &&
      (p.slug === slug || Boolean(p.legacySlugs?.includes(slug))),
  );
}

function duplicateSku(data: CatalogFile, sku: string, exceptSlug?: string): boolean {
  return data.products.some(
    (p) => p.slug !== exceptSlug && p.sku?.toUpperCase() === sku,
  );
}

function createProductFromInput(input: ProductInput, data: CatalogFile): Product {
  const problem = validateProductInput(input);
  if (problem) throw new CatalogError("invalid_product", problem);
  const name = input.name.trim();
  const slug = slugify(input.slug || name);
  if (!isValidCatalogSlug(slug)) {
    throw new CatalogError(
      "invalid_slug",
      "Enter a valid product slug using letters, numbers and hyphens.",
    );
  }
  const collection = findCollection(data, input.collectionSlug);
  if (!collection) {
    throw new CatalogError("collection_not_found", "That collection does not exist.");
  }
  if (duplicateProductSlug(data, slug)) {
    throw new CatalogError(
      "duplicate_product_slug",
      `A product with slug "${slug}" already exists.`,
      409,
    );
  }

  let sku: string | null;
  if (input.sku === undefined || input.sku === null || !input.sku.trim()) {
    sku = generateSku();
    for (let i = 0; i < 10 && duplicateSku(data, sku); i += 1) sku = generateSku();
    if (duplicateSku(data, sku)) {
      throw new CatalogError("sku_generation_failed", "Could not generate a unique SKU.");
    }
  } else {
    sku = normalizeSku(input.sku);
    if (!isValidSku(sku)) {
      throw new CatalogError(
        "invalid_sku",
        "SKU must be 2–40 letters, numbers, dots, underscores or hyphens.",
      );
    }
    if (duplicateSku(data, sku)) {
      throw new CatalogError("duplicate_sku", `A product with SKU "${sku}" already exists.`, 409);
    }
  }

  const images = input.images ?? [];
  const now = new Date().toISOString();
  const inventoryMode = input.inventoryMode ?? "legacy";
  const variantRecords: ProductVariant[] | undefined =
    inventoryMode === "variant"
      ? validVariantCombinations({ slug, sizes: input.sizes, colors: input.colors }).map(
          (variant) => ({
            ...variant,
            stock:
              input.variants?.find(
                (item) => item.size === variant.size && item.color === variant.color,
              )?.stock ?? 0,
          }),
        )
      : undefined;
  const stock =
    inventoryMode === "variant"
      ? (variantRecords ?? []).reduce((sum, variant) => sum + (variant.stock ?? 0), 0)
      : (input.stock ?? 0);
  return {
    slug,
    name,
    sku,
    homepageSection: input.homepageSection ?? null,
    inventoryMode,
    variants: variantRecords,
    collection: collection.name,
    collectionSlug: collection.slug,
    collectionOutOfStock: collection.outOfStock ?? false,
    price: input.price,
    coverImage: images.find((src) => !isVideoSrc(src)) ?? "",
    images,
    video: input.video ?? null,
    coverPos: input.coverPos ?? null,
    description: input.description ?? "",
    sizes: input.sizes ?? [],
    colors: input.colors ?? [],
    stock,
    featured: input.featured ?? false,
    published: input.published ?? true,
    care: input.care ?? null,
    fabric: input.fabric ?? null,
    sizeChart: input.sizeChart ?? null,
    createdAt: now,
    updatedAt: now,
  };
}

export const jsonCatalog: Catalog = {
  async listProducts(options) {
    const data = await read();
    return data.products.filter((p) => visible(p, options));
  },

  async getProduct(slug, options) {
    const data = await read();
    const product = findProduct(data, slug);
    if (!product || !visible(product, options)) return null;
    return product;
  },

  async listCollections() {
    const data = await read();
    return data.collections;
  },

  async createProduct(input) {
    let created: Product | undefined;
    await updateCatalog((data) => {
      created = createProductFromInput(input, data);
      data.products.push(created);
      return data;
    });
    if (!created) throw new CatalogError("product_create_failed", "Could not create the product.");
    return created;
  },

  async updateProduct(slug, input) {
    let updated: Product | null = null;
    await updateCatalog((data) => {
      const index = data.products.findIndex(
        (p) => p.slug === slug || Boolean(p.legacySlugs?.includes(slug)),
      );
      if (index < 0) {
        updated = null;
        return data;
      }
      const existing = data.products[index];
      const merged = mergeProductInput(existing, input);
      const problem = validateProductInput(merged);
      if (problem) throw new CatalogError("invalid_product", problem);

      const newSlug = merged.slug ?? existing.slug;
      if (!isValidCatalogSlug(newSlug)) {
        throw new CatalogError(
          "invalid_slug",
          "Enter a valid product slug using letters, numbers and hyphens.",
        );
      }
      if (newSlug !== existing.slug && duplicateProductSlug(data, newSlug, existing.slug)) {
        throw new CatalogError(
          "duplicate_product_slug",
          `A product with slug "${newSlug}" already exists.`,
          409,
        );
      }

      const collection = findCollection(data, merged.collectionSlug);
      if (!collection) {
        throw new CatalogError("collection_not_found", "That collection does not exist.");
      }

      let sku: string | null = existing.sku ?? null;
      if (input.sku !== undefined) {
        if (input.sku === null || !input.sku.trim()) {
          sku = null;
        } else {
          sku = normalizeSku(input.sku);
          if (!isValidSku(sku)) {
            throw new CatalogError(
              "invalid_sku",
              "SKU must be 2–40 letters, numbers, dots, underscores or hyphens.",
            );
          }
          if (duplicateSku(data, sku, existing.slug)) {
            throw new CatalogError("duplicate_sku", `A product with SKU "${sku}" already exists.`, 409);
          }
        }
      }

      const legacySlugs = [...(existing.legacySlugs ?? [])];
      if (newSlug !== existing.slug) legacySlugs.push(existing.slug);
      const uniqueLegacySlugs = [...new Set(legacySlugs)].filter((s) => s !== newSlug);

      const images = merged.images;
      const inventoryMode = merged.inventoryMode ?? existing.inventoryMode ?? "legacy";
      let variantRecords: ProductVariant[] | undefined = existing.variants;
      let stock = merged.stock;
      if (inventoryMode === "variant") {
        variantRecords = validVariantCombinations({
          slug: newSlug,
          sizes: merged.sizes,
          colors: merged.colors,
        }).map((variant) => ({
          ...variant,
          stock:
            merged.variants?.find(
              (item) => item.size === variant.size && item.color === variant.color,
            )?.stock ?? 0,
        }));
        stock = variantRecords.reduce((sum, variant) => sum + (variant.stock ?? 0), 0);
      } else {
        variantRecords = existing.variants;
        stock = merged.stock;
      }
      const product: Product = {
        ...existing,
        slug: newSlug,
        name: merged.name.trim(),
        sku,
        homepageSection: merged.homepageSection ?? null,
        inventoryMode,
        variants: variantRecords,
        legacySlugs: uniqueLegacySlugs.length > 0 ? uniqueLegacySlugs : undefined,
        collection: collection.name,
        collectionSlug: collection.slug,
        collectionOutOfStock: collection.outOfStock ?? false,
        price: merged.price,
        images,
        coverImage:
          existing.coverImage && images.includes(existing.coverImage)
            ? existing.coverImage
            : (images.find((src) => !isVideoSrc(src)) ?? ""),
        video: merged.video,
        coverPos: merged.coverPos ?? null,
        description: merged.description,
        sizes: merged.sizes,
        colors: merged.colors,
        stock,
        featured: merged.featured,
        published: merged.published,
        care: merged.care,
        fabric: merged.fabric,
        sizeChart: merged.sizeChart ?? null,
        updatedAt: new Date().toISOString(),
      };
      data.products[index] = product;
      updated = product;
      return data;
    });
    return updated;
  },

  async deleteProduct(slug) {
    let deleted = false;
    await updateCatalog((data) => {
      const before = data.products.length;
      data.products = data.products.filter((p) => p.slug !== slug);
      deleted = data.products.length !== before;
      return data;
    });
    return deleted;
  },

  async createCollection(input) {
    let created: Collection | undefined;
    await updateCatalog((data) => {
      const name = input.name.trim();
      const slug = slugify(input.slug || name);
      if (!isValidCatalogSlug(slug)) {
        throw new CatalogError(
          "invalid_slug",
          "A valid slug could not be generated. Please enter one using English letters or numbers.",
        );
      }
      if (data.collections.some((c) => c.name.trim().toLowerCase() === name.toLowerCase())) {
        throw new CatalogError(
          "duplicate_collection_name",
          "A collection with this name already exists.",
          409,
        );
      }
      if (data.collections.some((c) => c.slug === slug || Boolean(c.legacySlugs?.includes(slug)))) {
        throw new CatalogError(
          "duplicate_collection_slug",
          `A collection with slug "${slug}" already exists.`,
          409,
        );
      }
      const collection: Collection = {
        slug,
        name,
        homeFeatured: input.homeFeatured ?? false,
        outOfStock: input.outOfStock ?? false,
        coverImage: input.coverImage ?? "",
        coverVideo: input.coverVideo ?? null,
        description: input.description ?? null,
      };
      data.collections.push(collection);
      created = collection;
      return data;
    });
    if (!created) throw new CatalogError("collection_create_failed", "Could not create the collection.");
    return created;
  },

  async updateCollection(slug, input) {
    let updated: Collection | null = null;
    await updateCatalog((data) => {
      const index = data.collections.findIndex(
        (c) => c.slug === slug || Boolean(c.legacySlugs?.includes(slug)),
      );
      if (index < 0) {
        updated = null;
        return data;
      }
      const existing = data.collections[index];
      const name = input.name !== undefined ? input.name.trim() : existing.name;
      if (!name) throw new CatalogError("invalid_collection_name", "Collection name is required.");
      if (
        data.collections.some(
          (c, i) => i !== index && c.name.trim().toLowerCase() === name.toLowerCase(),
        )
      ) {
        throw new CatalogError(
          "duplicate_collection_name",
          "A collection with this name already exists.",
          409,
        );
      }

      const newSlug =
        input.slug !== undefined && input.slug.trim()
          ? slugify(input.slug)
          : existing.slug;
      if (!isValidCatalogSlug(newSlug)) {
        throw new CatalogError(
          "invalid_slug",
          "Enter a valid collection slug using letters, numbers and hyphens.",
        );
      }
      if (
        newSlug !== existing.slug &&
        data.collections.some(
          (c, i) =>
            i !== index &&
            (c.slug === newSlug || Boolean(c.legacySlugs?.includes(newSlug))),
        )
      ) {
        throw new CatalogError(
          "duplicate_collection_slug",
          `A collection with slug "${newSlug}" already exists.`,
          409,
        );
      }

      const legacySlugs = [...(existing.legacySlugs ?? [])];
      if (newSlug !== existing.slug) legacySlugs.push(existing.slug);
      const uniqueLegacySlugs = [...new Set(legacySlugs)].filter((s) => s !== newSlug);

      const collection: Collection = {
        ...existing,
        slug: newSlug,
        name,
        homeFeatured: input.homeFeatured ?? existing.homeFeatured ?? false,
        outOfStock: input.outOfStock ?? existing.outOfStock ?? false,
        legacySlugs: uniqueLegacySlugs.length > 0 ? uniqueLegacySlugs : undefined,
        coverImage: input.coverImage ?? existing.coverImage,
        coverVideo: input.coverVideo !== undefined ? input.coverVideo : (existing.coverVideo ?? null),
        description: input.description !== undefined ? input.description : existing.description,
      };
      data.collections[index] = collection;
      if (newSlug !== existing.slug || name !== existing.name || collection.outOfStock !== existing.outOfStock) {
        data.products = data.products.map((p) =>
          p.collectionSlug === existing.slug || Boolean(existing.legacySlugs?.includes(p.collectionSlug))
            ? {
                ...p,
                collection: name,
                collectionSlug: newSlug,
                collectionOutOfStock: collection.outOfStock ?? false,
              }
            : p,
        );
      }
      updated = collection;
      return data;
    });
    return updated;
  },

  async deleteCollection(slug) {
    let deleted = false;
    await updateCatalog((data) => {
      const existing = findCollection(data, slug);
      if (!existing) {
        deleted = false;
        return data;
      }
      const inUse = data.products.filter(
        (p) =>
          p.collectionSlug === existing.slug ||
          Boolean(existing.legacySlugs?.includes(p.collectionSlug)),
      );
      if (inUse.length > 0) {
        throw new CatalogError(
          "collection_in_use",
          `Cannot delete: ${inUse.length} product${inUse.length === 1 ? "" : "s"} still use this collection.`,
          409,
          { count: inUse.length },
        );
      }
      const before = data.collections.length;
      data.collections = data.collections.filter((c) => c.slug !== existing.slug);
      deleted = data.collections.length !== before;
      return data;
    });
    return deleted;
  },
};
