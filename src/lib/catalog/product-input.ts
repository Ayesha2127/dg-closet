import type { Product, ProductInput } from "./types";

export function mergeProductInput(
  existing: Product,
  body: Partial<ProductInput>,
): ProductInput {
  return {
    name: body.name !== undefined ? body.name : existing.name,
    slug: body.slug !== undefined ? body.slug : existing.slug,
    sku: body.sku !== undefined ? body.sku : (existing.sku ?? null),
    homepageSection:
      body.homepageSection !== undefined
        ? body.homepageSection
        : (existing.homepageSection ?? null),
    inventoryMode: body.inventoryMode !== undefined ? body.inventoryMode : (existing.inventoryMode ?? "legacy"),
    variants:
      body.variants !== undefined
        ? body.variants
        : existing.variants?.map((variant) => ({
            id: variant.id,
            size: variant.size,
            color: variant.color,
            stock: variant.stock ?? 0,
          })),
    collectionSlug:
      body.collectionSlug !== undefined ? body.collectionSlug : existing.collectionSlug,
    collectionName:
      body.collectionName !== undefined ? body.collectionName : existing.collection,
    collectionOutOfStock:
      body.collectionOutOfStock !== undefined
        ? body.collectionOutOfStock
        : (existing.collectionOutOfStock ?? false),
    price: body.price !== undefined ? body.price : existing.price,
    description: body.description !== undefined ? body.description : existing.description,
    sizes: body.sizes !== undefined ? body.sizes : existing.sizes,
    colors: body.colors !== undefined ? body.colors : existing.colors,
    stock: body.stock !== undefined ? body.stock : existing.stock,
    featured: body.featured !== undefined ? body.featured : existing.featured,
    published: body.published !== undefined ? body.published : existing.published,
    images: body.images !== undefined ? body.images : existing.images,
    video: body.video !== undefined ? body.video : existing.video,
    coverPos: body.coverPos !== undefined ? body.coverPos : (existing.coverPos ?? null),
    care: body.care !== undefined ? body.care : existing.care,
    fabric: body.fabric !== undefined ? body.fabric : existing.fabric,
    sizeChart: body.sizeChart !== undefined ? body.sizeChart : (existing.sizeChart ?? null),
  };
}
