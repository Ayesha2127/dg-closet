import { unstable_cache } from "next/cache";
import { getCatalog } from "@/lib/catalog";
import { readStoreConfig } from "./store-config";

const catalogOptions = { revalidate: 60, tags: ["catalog"] };
const storeConfigOptions = { revalidate: 60, tags: ["store-config"] };

export const getPublicProducts = unstable_cache(
  async () => getCatalog().listProducts(),
  ["public-products"],
  catalogOptions,
);

export const getPublicCollections = unstable_cache(
  async () => getCatalog().listCollections(),
  ["public-collections"],
  catalogOptions,
);

export const getPublicProduct = unstable_cache(
  async (slug: string) => getCatalog().getProduct(slug),
  ["public-product"],
  catalogOptions,
);

export const getPublicStoreConfig = unstable_cache(
  async () => readStoreConfig(),
  ["public-store-config"],
  storeConfigOptions,
);
