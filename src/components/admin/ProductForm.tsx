"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import type { Collection, HomepageSection, InventoryMode, Product, ProductInput } from "@/lib/catalog/types";
import { validVariantCombinations } from "@/lib/catalog/variants";
import VariantStockEditor, {
  variantStockKey,
  type VariantStockDraft,
} from "@/components/admin/VariantStockEditor";
import { isVideoSrc } from "@/lib/catalog/types";

const PRESET_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

type Props = {
  product?: Product;
  collections: Collection[];
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export default function ProductForm({ product, collections }: Props) {
  const router = useRouter();
  const toast = useToast();
  const isNew = !product;

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [collectionSlug, setCollectionSlug] = useState(
    product?.collectionSlug ?? collections[0]?.slug ?? "",
  );
  const [price, setPrice] = useState(
    product?.price === null || product?.price === undefined
      ? ""
      : String(product.price),
  );
  const [description, setDescription] = useState(product?.description ?? "");
  const [sizes, setSizes] = useState<string[]>(product?.sizes ?? ["S", "M", "L"]);
  const [customSize, setCustomSize] = useState("");
  const [colors, setColors] = useState<string[]>(product?.colors ?? []);
  const [colorDraft, setColorDraft] = useState("");
  const [stock, setStock] = useState(String(product?.stock ?? 0));
  const [inventoryMode, setInventoryMode] = useState<InventoryMode>(
    product?.inventoryMode ?? "legacy",
  );
  const [variantStocks, setVariantStocks] = useState<VariantStockDraft>(() =>
    Object.fromEntries(
      (product?.variants ?? []).map((variant) => [
        variantStockKey(variant.size, variant.color),
        variant.stock === null ? "" : String(variant.stock),
      ]),
    ),
  );
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [homepageSection, setHomepageSection] = useState<HomepageSection | "">(
    product?.homepageSection ?? "",
  );
  const [published, setPublished] = useState(product?.published ?? true);
  const [care, setCare] = useState(product?.care ?? "");
  const [fabric, setFabric] = useState(product?.fabric ?? "");
  const [sizeChart, setSizeChart] = useState(product?.sizeChart ?? "");
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [video, setVideo] = useState<string | null>(product?.video ?? null);

  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(name));
  }, [name, slugTouched]);

  const toggleSize = (size: string) =>
    setSizes((list) =>
      list.includes(size) ? list.filter((s) => s !== size) : [...list, size],
    );

  const addCustomSize = () => {
    const value = customSize.trim().slice(0, 12);
    if (value && !sizes.includes(value)) setSizes((list) => [...list, value]);
    setCustomSize("");
  };

  const addColor = () => {
    const value = colorDraft.trim().slice(0, 40);
    if (value && !colors.includes(value)) setColors((list) => [...list, value]);
    setColorDraft("");
  };

  const removeColor = (color: string) =>
    setColors((list) => list.filter((c) => c !== color));

  /** Swap an image with its neighbour — gallery order is the array order. */
  const moveImage = (from: number, to: number) =>
    setImages((list) => {
      if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
        return list;
      }
      const next = [...list];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });

  /** Promote an image to the first non-video slot (the storefront cover). */
  const setAsCover = (index: number) =>
    setImages((list) => {
      const item = list[index];
      if (!item || isVideoSrc(item)) return list;
      const coverAt = list.findIndex((src) => !isVideoSrc(src));
      if (coverAt === index) return list;
      const next = [...list];
      next.splice(index, 1);
      next.splice(coverAt, 0, item);
      return next;
    });

  const uploadFiles = async (files: FileList | null, kind: "image" | "video") => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("kind", kind);
        const res = await fetch("/api/admin/media", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Upload failed.");
          break;
        }
        if (kind === "image") {
          setImages((list) =>
            list.includes(data.url) ? list : [...list, data.url],
          );
        } else {
          setVideo(data.url);
        }
      }
    } catch {
      setError("Network error while uploading.");
    } finally {
      setUploading(false);
      if (kind === "image" && imageInputRef.current)
        imageInputRef.current.value = "";
      if (kind === "video" && videoInputRef.current)
        videoInputRef.current.value = "";
    }
  };

  const addImageUrl = () => {
    const url = window.prompt(
      "Paste an image URL (e.g. /collection/qurbat1/dg-1.jpg):",
    );
    if (url && url.trim() && !images.includes(url.trim())) {
      setImages((list) => [...list, url.trim()]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!collectionSlug) {
      setError("Choose a collection. Create one from Collections first.");
      return;
    }
    if (sizes.length === 0) {
      setError("Add at least one size.");
      return;
    }

    let variantPayload: ProductInput["variants"];
    let stockValue = Number(stock) || 0;
    if (inventoryMode === "variant") {
      const combinations = validVariantCombinations({
        slug: slug || slugify(name),
        sizes,
        colors,
      });
      variantPayload = combinations.map((variant) => ({
        size: variant.size,
        color: variant.color,
        stock: Number(variantStocks[variantStockKey(variant.size, variant.color)]),
      }));
      if (
        combinations.length === 0 ||
        variantPayload.some(
          (variant) =>
            !variantStocks[variantStockKey(variant.size, variant.color)]?.trim() ||
            variant.stock === null ||
            !Number.isInteger(variant.stock) ||
            variant.stock < 0,
        )
      ) {
        setError("Enter a whole-number stock quantity for every size/colour combination.");
        return;
      }
      stockValue = variantPayload.reduce((sum, variant) => sum + (variant.stock ?? 0), 0);
    }

    const payload: Partial<ProductInput> = {
      name,
      slug,
      sku: sku.trim() || null,
      collectionSlug,
      price: price.trim() === "" ? null : Number(price),
      description,
      sizes,
      colors,
      stock: stockValue,
      inventoryMode,
      variants: variantPayload,
      featured,
      homepageSection: homepageSection || null,
      published,
      images,
      video,
      care: care.trim() || null,
      fabric: fabric.trim() || null,
      sizeChart: sizeChart.trim() || null,
    };

    setBusy(true);
    try {
      const res = await fetch(
        isNew ? "/api/admin/products" : `/api/admin/products/${product!.slug}`,
        {
          method: isNew ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save the product.");
        return;
      }
      toast.success(isNew ? "Product created" : "Product saved");
      router.push("/admin/products");
      router.refresh();
    } catch {
      setError("Network error — the product was not saved.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <p role="alert" className="rounded-sm border border-[#a4433f]/40 bg-[#a4433f]/10 p-3 text-sm text-[#a4433f]">
          {error}
        </p>
      )}

      <section className="rounded-sm border border-ink/10 bg-white p-5">
        <h2 className="font-serif text-xl text-ink">Basics</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="p-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Name <span className="text-mauve-deep">*</span>
            </label>
            <input id="p-name" className="input-field" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="p-slug" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Slug (URL)
            </label>
            <input
              id="p-slug"
              className="input-field font-mono"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
            />
            <p className="mt-1 text-xs text-taupe">
              Edited slugs are saved. Previous product URLs redirect to the current URL.
            </p>
          </div>
          <div>
            <label htmlFor="p-sku" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              SKU / internal code
            </label>
            <input
              id="p-sku"
              className="input-field font-mono uppercase"
              value={sku}
              onChange={(e) => setSku(e.target.value.toUpperCase())}
              placeholder="Auto-generated if left blank"
              maxLength={40}
            />
            <p className="mt-1 text-xs text-taupe">
              Existing products without a SKU remain valid. SKUs must be unique.
            </p>
          </div>
          <div>
            <label htmlFor="p-collection" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Collection <span className="text-mauve-deep">*</span>
            </label>
            <select
              id="p-collection"
              className="input-field"
              value={collectionSlug}
              onChange={(e) => setCollectionSlug(e.target.value)}
              required
            >
              {collections.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
              {collections.length === 0 && <option value="">Create a collection first</option>}
            </select>
            <p className="mt-1 text-xs text-taupe">
              Collections are created and managed separately.{" "}
              <Link href="/admin/collections" className="text-mauve-deep underline">
                Open Collections
              </Link>
            </p>
          </div>
          <div>
            <label htmlFor="p-price" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Price (PKR)
            </label>
            <input
              id="p-price"
              type="number"
              min={1}
              step={1}
              className="input-field"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Empty = price to be announced"
            />
            <p className="mt-1 text-xs text-taupe">
              Purchasable products require a positive price.
            </p>
          </div>
          <div>
            <label htmlFor="p-stock" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Stock <span className="text-mauve-deep">*</span>
            </label>
            <input
              id="p-stock"
              type="number"
              min={0}
              step={1}
              className="input-field"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              disabled={inventoryMode === "variant"}
            />
            {inventoryMode === "variant" && (
              <p className="mt-1 text-xs text-taupe">
                Variant mode uses the quantities entered below.
              </p>
            )}
          </div>
          <div>
            <label htmlFor="p-homepage-section" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Homepage section
            </label>
            <select
              id="p-homepage-section"
              className="input-field"
              value={homepageSection}
              onChange={(e) => setHomepageSection(e.target.value as typeof homepageSection)}
            >
              <option value="">Not shown in homepage sections</option>
              <option value="new-arrivals">New Arrivals</option>
              <option value="festive">Festive Collection</option>
              <option value="winter">Winter Collection</option>
            </select>
            <p className="mt-1 text-xs text-taupe">
              Controls this product’s managed homepage placement.
            </p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="p-description" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Description
            </label>
            <textarea
              id="p-description"
              rows={4}
              className="input-field"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-6">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="h-4 w-4 accent-[#8b5f77]" />
            Featured — prioritised in catalogue sorting and featured-collection cards
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="h-4 w-4 accent-[#8b5f77]" />
            Published (visible in shop)
          </label>
        </div>
      </section>

      <section className="rounded-sm border border-ink/10 bg-white p-5">
        <h2 className="font-serif text-xl text-ink">
          Sizes <span className="text-mauve-deep">*</span>
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {[...new Set([...PRESET_SIZES, ...sizes])].map((size) => {
            const active = sizes.includes(size);
            return (
              <button
                key={size}
                type="button"
                onClick={() => toggleSize(size)}
                aria-pressed={active}
                className={`min-w-11 rounded-full border px-3.5 py-2 text-sm transition-colors ${
                  active
                    ? "border-ink bg-ink text-white"
                    : "border-mauve-deep/30 text-ink-soft hover:border-mauve-deep"
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            className="input-field w-40"
            placeholder="Custom size"
            value={customSize}
            onChange={(e) => setCustomSize(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomSize();
              }
            }}
          />
          <button type="button" onClick={addCustomSize} className="btn-outline">
            Add size
          </button>
        </div>
      </section>

      <section className="rounded-sm border border-ink/10 bg-white p-5">
        <h2 className="font-serif text-xl text-ink">Colours</h2>
        <p className="mt-1 text-xs text-taupe">
          Optional — add every colour this dress is available in and customers
          pick one at checkout. Leave empty if the product has no colour
          options.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {colors.map((color) => (
            <span
              key={color}
              className="inline-flex items-center gap-2 rounded-full border border-mauve-deep/30 bg-ivory-deep/60 px-3 py-1.5 text-sm text-ink"
            >
              {color}
              <button
                type="button"
                onClick={() => removeColor(color)}
                aria-label={`Remove colour ${color}`}
                className="text-taupe transition-colors hover:text-[#a4433f]"
              >
                ×
              </button>
            </span>
          ))}
          {colors.length === 0 && (
            <span className="text-sm text-taupe">
              No colours — the product page will hide the colour picker.
            </span>
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            className="input-field w-56"
            placeholder="e.g. Ivory, Mauve, Olive…"
            value={colorDraft}
            onChange={(e) => setColorDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addColor();
              }
            }}
          />
          <button type="button" onClick={addColor} className="btn-outline">
            Add colour
          </button>
        </div>
      </section>

      <VariantStockEditor
        productSlug={slug || slugify(name)}
        sizes={sizes}
        colors={colors}
        inventoryMode={inventoryMode}
        legacyStock={stock}
        variantStocks={variantStocks}
        onModeChange={setInventoryMode}
        onStockChange={(key, value) =>
          setVariantStocks((current) => ({ ...current, [key]: value }))
        }
      />

      <section className="rounded-sm border border-ink/10 bg-white p-5">
        <h2 className="font-serif text-xl text-ink">Media</h2>
        <p className="mt-1 text-xs text-taupe">
          Use ↑ / ↓ to reorder and “Cover” to pick the thumbnail. The first
          photo becomes the cover (videos listed first stay first in the
          storefront gallery). JPG, PNG, or WEBP ≤6 MB · video MP4/WEBM ≤50 MB.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {images.map((src, i) => {
            const thumbIsVideo = isVideoSrc(src);
            const coverIndex = images.findIndex((s) => !isVideoSrc(s));
            return (
              <div key={`${src}-${i}`} className="group relative aspect-[3/4] overflow-hidden rounded-sm bg-ivory-deep">
                {thumbIsVideo ? (
                  <video
                    src={src}
                    preload="metadata"
                    muted
                    playsInline
                    aria-hidden="true"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element -- uploaded media URLs */
                  <img src={src} alt={`Image ${i + 1}`} className="h-full w-full object-cover" />
                )}
                {thumbIsVideo && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ivory/85 text-ink">
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
                        <path d="M3 1.5v9l7-4.5-7-4.5z" />
                      </svg>
                    </span>
                  </span>
                )}
                {i === coverIndex && (
                  <span className="absolute left-1 top-1 rounded-full bg-ink/80 px-2 py-0.5 text-[10px] uppercase tracking-wider text-white">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setImages((list) => list.filter((_, idx) => idx !== i))}
                  aria-label={`Remove image ${i + 1}`}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink/80 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                >
                  ×
                </button>

                {/* Reorder controls — gallery order is the array order. */}
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-ink/70 px-1 py-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                  <button
                    type="button"
                    onClick={() => moveImage(i, i - 1)}
                    disabled={i === 0}
                    aria-label={`Move image ${i + 1} earlier`}
                    className="flex h-6 w-6 items-center justify-center rounded-sm text-xs text-white transition-colors hover:bg-white/20 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(i, i + 1)}
                    disabled={i === images.length - 1}
                    aria-label={`Move image ${i + 1} later`}
                    className="flex h-6 w-6 items-center justify-center rounded-sm text-xs text-white transition-colors hover:bg-white/20 disabled:opacity-30"
                  >
                    ↓
                  </button>
                  {!thumbIsVideo && i !== coverIndex && (
                    <button
                      type="button"
                      onClick={() => setAsCover(i)}
                      aria-label={`Set image ${i + 1} as cover`}
                      className="rounded-sm px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-white transition-colors hover:bg-white/20"
                    >
                      Cover
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            disabled={uploading}
            className="btn-outline disabled:opacity-50"
          >
            {uploading ? "Uploading…" : "Upload images"}
          </button>
          <button type="button" onClick={addImageUrl} className="btn-outline">
            Add image URL
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            onChange={(e) => uploadFiles(e.target.files, "image")}
          />
        </div>

        <div className="mt-6 border-t border-ink/10 pt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink">Product video</p>
          {video ? (
            <div className="mt-3 flex items-center gap-4 rounded-sm border border-ink/10 bg-ivory-deep/50 p-3">
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink-soft">{video}</span>
              <button
                type="button"
                onClick={() => setVideo(null)}
                className="text-xs uppercase tracking-[0.15em] text-[#a4433f] hover:underline"
              >
                Remove
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              disabled={uploading}
              className="mt-3 block w-full rounded-sm border border-dashed border-mauve bg-rose/30 px-4 py-6 text-center text-sm text-ink-soft transition-colors hover:border-mauve-deep hover:bg-rose/60 disabled:opacity-50"
            >
              {uploading ? "Uploading…" : "Upload a video (optional)"}
            </button>
          )}
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm"
            className="sr-only"
            onChange={(e) => uploadFiles(e.target.files, "video")}
          />
        </div>
      </section>

      <section className="rounded-sm border border-ink/10 bg-white p-5">
        <h2 className="font-serif text-xl text-ink">Details <span className="text-sm font-sans font-normal text-taupe">(optional)</span></h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="p-fabric" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">Fabric</label>
            <textarea id="p-fabric" rows={2} className="input-field" value={fabric} onChange={(e) => setFabric(e.target.value)} />
          </div>
          <div>
            <label htmlFor="p-care" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">Care</label>
            <textarea id="p-care" rows={2} className="input-field" value={care} onChange={(e) => setCare(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="p-sizechart" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Size chart image URL <span className="font-normal text-taupe">(optional)</span>
            </label>
            <input
              id="p-sizechart"
              type="text"
              className="input-field"
              placeholder="/size-chart.jpg"
              value={sizeChart}
              onChange={(e) => setSizeChart(e.target.value)}
            />
            <p className="mt-1.5 text-xs text-taupe">
              Shown as a thumbnail in the product gallery — customers tap it to
              view the chart. Leave empty until the image is uploaded.
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4 pb-6">
        <button type="submit" disabled={busy || uploading} className="btn-primary disabled:opacity-50">
          {busy ? "Saving…" : isNew ? "Create product" : "Save changes"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          className="btn-outline"
        >
          Cancel
        </button>
        {product && (
          <span className="text-xs uppercase tracking-[0.15em] text-taupe">
            {product.published ? "Published" : "Draft"} · stock {product.stock}
          </span>
        )}
      </div>
    </form>
  );
}
