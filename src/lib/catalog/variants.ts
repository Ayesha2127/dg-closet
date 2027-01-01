import type { Product, ProductVariant } from "./types";

function hashVariantKey(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function variantIdFor(slug: string, size: string, color: string): string {
  return `dgv-${slug}-${size || "one-size"}-${color || "no-colour"}-${hashVariantKey(`${size}\u0000${color}`)}`
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-");
}

export function validVariantCombinations(
  product: Pick<Product, "slug" | "sizes" | "colors">,
): Array<{ id: string; size: string; color: string }> {
  const colors = product.colors.length > 0 ? product.colors : [""];
  return product.sizes.flatMap((size) =>
    colors.map((color) => ({
      id: variantIdFor(product.slug, size, color),
      size,
      color,
    })),
  );
}

export function productVariants(product: Product): ProductVariant[] {
  if (product.inventoryMode === "variant" && Array.isArray(product.variants)) {
    return product.variants;
  }
  return validVariantCombinations(product).map((variant) => ({
    ...variant,
    stock: null,
  }));
}

export function findProductVariant(
  product: Product,
  size: string,
  color: string,
): ProductVariant | undefined {
  return productVariants(product).find(
    (variant) => variant.size === size && variant.color === color,
  );
}

export function availableVariantStock(
  product: Product,
  size: string,
  color: string,
): number {
  if (product.collectionOutOfStock) return 0;
  if (product.inventoryMode === "variant") {
    const variant = findProductVariant(product, size, color);
    return typeof variant?.stock === "number" ? variant.stock : 0;
  }
  return product.stock;
}

export function totalAvailableStock(product: Product): number {
  if (product.collectionOutOfStock) return 0;
  if (product.inventoryMode === "variant") {
    return productVariants(product).reduce(
      (sum, variant) => sum + (typeof variant.stock === "number" ? Math.max(0, variant.stock) : 0),
      0,
    );
  }
  return Math.max(0, product.stock);
}

export function isProductAvailable(product: Product): boolean {
  return totalAvailableStock(product) > 0;
}

export function isVariantAvailable(
  product: Product,
  size: string,
  color: string,
  quantity = 1,
): boolean {
  if (!product.sizes.includes(size)) return false;
  if (product.colors.length > 0 && !product.colors.includes(color)) return false;
  if (!Number.isInteger(quantity) || quantity < 1) return false;
  return availableVariantStock(product, size, color) >= quantity;
}
