import { readJson, writeJson } from "./store";
import { defaultStoreConfig, type StoreConfig } from "@/config/store";
import { normaliseDeliveryCharges } from "@/config/delivery";

/**
 * Runtime store configuration (bank details, city-based delivery charges,
 * contact email) persisted through the storage layer. Defaults are the
 * brand's delivery rates + placeholders until the owner saves real bank
 * details in Admin → Settings.
 */

const FILE = "store-config.json";

export async function readStoreConfig(): Promise<StoreConfig> {
  const partial = await readJson<Partial<StoreConfig> & { deliveryCharge?: number | null }>(
    FILE,
    {},
  );
  // Drop the legacy flat rate so city-based charges stay the only source.
  delete partial.deliveryCharge;
  return {
    ...defaultStoreConfig,
    ...partial,
    deliveryCharges: normaliseDeliveryCharges(partial.deliveryCharges),
    bank: { ...defaultStoreConfig.bank, ...(partial.bank ?? {}) },
  };
}

export async function writeStoreConfig(cfg: StoreConfig): Promise<void> {
  await writeJson(FILE, cfg);
}
