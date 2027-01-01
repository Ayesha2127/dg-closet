import {
  isValidCatalogSlug,
  isValidSku,
  normalizeSku,
  slugify,
  type CollectionInput,
  type CollectionPatch,
  type ProductInput,
} from "./types";
import { validVariantCombinations } from "./variants";

function validateOptionalUrl(value: unknown, label: string): string | null {
  if (value === null) return null;
  if (typeof value !== "string" || value.length > 2000) {
    return `Invalid ${label} URL.`;
  }
  return null;
}

export function validateProductInput(
  body: Partial<ProductInput>,
  options: { partial?: boolean } = {},
): string | null {
  const partial = options.partial ?? false;

  if (!partial || body.name !== undefined) {
    const name = (body.name ?? "").trim();
    if (name.length < 2) return "Enter a product name.";
    if (name.length > 80) return "Name must be 80 characters or fewer.";
  }

  if (!partial || body.collectionSlug !== undefined) {
    if (typeof body.collectionSlug !== "string" || !body.collectionSlug.trim() || body.collectionSlug.length > 60) {
      return "Choose an existing collection.";
    }
  }

  if (body.slug !== undefined) {
    if (typeof body.slug !== "string" || !isValidCatalogSlug(body.slug)) {
      return "Enter a valid product slug using letters, numbers and hyphens.";
    }
  }

  if (body.sku !== undefined && body.sku !== null) {
    if (typeof body.sku !== "string" || !isValidSku(normalizeSku(body.sku))) {
      return "SKU must be 2–40 letters, numbers, dots, underscores or hyphens.";
    }
  }

  if (
    body.homepageSection !== undefined &&
    body.homepageSection !== null &&
    !["new-arrivals", "festive", "winter"].includes(body.homepageSection)
  ) {
    return "Invalid homepage section.";
  }

  if (body.price !== null && body.price !== undefined) {
    const n = Number(body.price);
    if (!Number.isFinite(n) || n < 0 || n > 10_000_000) {
      return "Price must be zero or a positive amount.";
    }
  }

  if (!partial || body.sizes !== undefined) {
    const sizes = Array.isArray(body.sizes) ? body.sizes : [];
    if (sizes.length === 0) return "Add at least one size.";
    if (sizes.some((s) => typeof s !== "string" || !s.trim() || s.length > 12)) {
      return "Sizes must be short labels.";
    }
  }

  if (body.colors !== undefined) {
    if (!Array.isArray(body.colors) || body.colors.length > 30) {
      return "A product can have at most 30 colours.";
    }
    if (body.colors.some((c) => typeof c !== "string" || !c.trim() || c.length > 40)) {
      return "Colour names must be 40 characters or fewer.";
    }
  }

  if (body.stock !== undefined) {
    const stock = Number(body.stock);
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) {
      return "Stock must be a whole number.";
    }
  }

  if (body.images !== undefined) {
    if (!Array.isArray(body.images) || body.images.length > 30) {
      return "A product can have at most 30 images.";
    }
    if (body.images.some((i) => typeof i !== "string" || !i.trim() || i.length > 2000)) {
      return "Invalid image URL.";
    }
  }

  if (body.video !== undefined) {
    const problem = validateOptionalUrl(body.video, "video");
    if (problem) return problem;
  }

  if (body.coverPos !== undefined && body.coverPos !== null) {
    if (typeof body.coverPos !== "string" || body.coverPos.length > 100) {
      return "Invalid cover position.";
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string" || body.description.length > 5000) {
      return "Description must be 5000 characters or fewer.";
    }
  }

  if (body.care !== undefined && body.care !== null) {
    if (typeof body.care !== "string" || body.care.length > 2000) {
      return "Care details must be 2000 characters or fewer.";
    }
  }

  if (body.fabric !== undefined && body.fabric !== null) {
    if (typeof body.fabric !== "string" || body.fabric.length > 2000) {
      return "Fabric details must be 2000 characters or fewer.";
    }
  }

  if (body.sizeChart !== undefined) {
    const problem = validateOptionalUrl(body.sizeChart, "size-chart");
    if (problem) return problem;
  }

  if (body.featured !== undefined && typeof body.featured !== "boolean") {
    return "Invalid featured setting.";
  }

  if (
    body.inventoryMode !== undefined &&
    body.inventoryMode !== "legacy" &&
    body.inventoryMode !== "variant"
  ) {
    return "Invalid inventory mode.";
  }

  if (body.variants !== undefined) {
    if (!Array.isArray(body.variants) || body.variants.length > 500) {
      return "Invalid variant inventory.";
    }
    if (
      body.variants.some(
        (v) =>
          !v ||
          typeof v.size !== "string" ||
          !v.size.trim() ||
          v.size.length > 12 ||
          typeof v.color !== "string" ||
          v.color.length > 40 ||
          (v.stock !== null && (!Number.isInteger(v.stock) || v.stock < 0 || v.stock > 100000)),
      )
    ) {
      return "Each variant requires a valid size, colour and whole-number stock.";
    }
  }

  if (body.inventoryMode === "variant") {
    const expected = validVariantCombinations({
      slug: body.slug || "product",
      sizes: Array.isArray(body.sizes) ? body.sizes : [],
      colors: Array.isArray(body.colors) ? body.colors : [],
    });
    const supplied = body.variants ?? [];
    if (supplied.length !== expected.length || supplied.some((v) => v.stock === null)) {
      return "Enter stock for every valid size/colour combination before activating variant inventory.";
    }
    const keys = new Set(supplied.map((v) => `${v.size}\u0000${v.color}`));
    if (keys.size !== expected.length) {
      return "Variant inventory contains duplicate combinations.";
    }
    for (const variant of expected) {
      if (!keys.has(`${variant.size}\u0000${variant.color}`)) {
        return "Enter stock for every valid size/colour combination before activating variant inventory.";
      }
    }
  }

  if (body.published !== undefined && typeof body.published !== "boolean") {
    return "Invalid published setting.";
  }
  if (body.collectionOutOfStock !== undefined && typeof body.collectionOutOfStock !== "boolean") {
    return "Invalid collection availability.";
  }

  if (body.collectionName !== undefined) {
    if (typeof body.collectionName !== "string" || body.collectionName.length > 80) {
      return "Invalid collection name.";
    }
  }

  return null;
}

export function resolveCollectionSlug(name: string, explicitSlug?: string): string | null {
  const source = explicitSlug?.trim() || slugify(name);
  return isValidCatalogSlug(source) ? source : null;
}

export function validateCollectionInput(
  body: Partial<CollectionInput> & Partial<CollectionPatch>,
  options: { partial?: boolean } = {},
): string | null {
  const partial = options.partial ?? false;

  if (!partial || body.name !== undefined) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 60) {
      return "Collection name must be 2–60 characters.";
    }
  }

  if (body.slug !== undefined) {
    if (typeof body.slug !== "string" || !isValidCatalogSlug(body.slug)) {
      return "Enter a valid collection slug using letters, numbers and hyphens.";
    }
  }

  if (!partial || body.slug !== undefined || body.name !== undefined) {
    const name = typeof body.name === "string" ? body.name : "";
    const slug = resolveCollectionSlug(name, typeof body.slug === "string" ? body.slug : undefined);
    if (!slug) {
      return "A valid slug could not be generated. Please enter one using English letters or numbers.";
    }
  }

  if (body.coverImage !== undefined) {
    const problem = validateOptionalUrl(body.coverImage, "cover image");
    if (problem) return problem;
  }

  if (body.coverVideo !== undefined) {
    const problem = validateOptionalUrl(body.coverVideo, "cover video");
    if (problem) return problem;
  }

  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== "string" || body.description.length > 2000) {
      return "Collection description must be 2000 characters or fewer.";
    }
  }

  if (body.homeFeatured !== undefined && typeof body.homeFeatured !== "boolean") {
    return "Invalid featured collection setting.";
  }

  if (body.outOfStock !== undefined && typeof body.outOfStock !== "boolean") {
    return "Invalid out-of-stock setting.";
  }

  return null;
}
