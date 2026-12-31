"use client";

import { validVariantCombinations } from "@/lib/catalog/variants";
import type { InventoryMode } from "@/lib/catalog/types";

export type VariantStockDraft = Record<string, string>;

export function variantStockKey(size: string, color: string): string {
  return `${size}\u0000${color}`;
}

export default function VariantStockEditor({
  productSlug,
  sizes,
  colors,
  inventoryMode,
  legacyStock,
  variantStocks,
  onModeChange,
  onStockChange,
}: {
  productSlug: string;
  sizes: string[];
  colors: string[];
  inventoryMode: InventoryMode;
  legacyStock: string;
  variantStocks: VariantStockDraft;
  onModeChange: (mode: InventoryMode) => void;
  onStockChange: (key: string, value: string) => void;
}) {
  const combinations = validVariantCombinations({ slug: productSlug || "product", sizes, colors });
  const complete =
    combinations.length > 0 &&
    combinations.every((variant) => {
      const value = variantStocks[variantStockKey(variant.size, variant.color)];
      return value !== undefined && value.trim() !== "" && Number.isInteger(Number(value)) && Number(value) >= 0;
    });
  const total = complete
    ? combinations.reduce(
        (sum, variant) =>
          sum + Number(variantStocks[variantStockKey(variant.size, variant.color)]),
        0,
      )
    : null;

  return (
    <section className="rounded-sm border border-ink/10 bg-white p-5">
      <h2 className="font-serif text-xl text-ink">Variant inventory</h2>

      {inventoryMode === "legacy" ? (
        <div className="mt-3">
          <p className="text-sm leading-relaxed text-ink-soft">
            Current product stock: <strong className="text-ink">{legacyStock || "0"}</strong>.
            Existing products use this shared stock until exact quantities are supplied for every
            size/colour combination. No variant quantities have been invented.
          </p>
          <button
            type="button"
            onClick={() => onModeChange("variant")}
            disabled={sizes.length === 0}
            className="btn-outline mt-4 disabled:opacity-40"
          >
            Set up variant stock
          </button>
        </div>
      ) : (
        <div className="mt-3">
          <p className="text-sm leading-relaxed text-ink-soft">
            Enter the exact available quantity for every valid combination. Saving activates strict
            variant inventory for this product.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {combinations.map((variant) => {
              const key = variantStockKey(variant.size, variant.color);
              return (
                <div key={key} className="rounded-sm border border-ink/10 bg-ivory-deep/40 p-3">
                  <label htmlFor={`variant-${variant.id}`} className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                    {variant.size} · {variant.color || "One colour"}
                  </label>
                  <input
                    id={`variant-${variant.id}`}
                    type="number"
                    min={0}
                    step={1}
                    className="input-field mt-2"
                    placeholder="Required"
                    value={variantStocks[key] ?? ""}
                    onChange={(e) => onStockChange(key, e.target.value)}
                  />
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-taupe">
            {complete
              ? `Complete — total variant stock: ${total}`
              : "Every combination requires a whole-number quantity before variant inventory can be saved."}
          </p>
          <button type="button" onClick={() => onModeChange("legacy")} className="link-underline mt-4 text-xs text-ink">
            Use legacy product stock instead
          </button>
        </div>
      )}
    </section>
  );
}
