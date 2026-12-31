import type { Catalog } from "./types";
import { jsonCatalog } from "./json-store";

const globalStore = globalThis as typeof globalThis & {
  __dgCatalog?: Catalog;
};

export function getCatalog(): Catalog {
  if (!globalStore.__dgCatalog) globalStore.__dgCatalog = jsonCatalog;
  return globalStore.__dgCatalog;
}

export * from "./types";
