"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import type { Collection, Product } from "@/lib/catalog/types";

type SortKey = "featured" | "price-asc" | "price-desc" | "name-asc";

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name-asc", label: "Name: A–Z" },
];

function sortProducts(list: Product[], sort: SortKey): Product[] {
  const copy = [...list];
  switch (sort) {
    case "price-asc":
      return copy.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    case "price-desc":
      return copy.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    case "name-asc":
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return copy.sort((a, b) => Number(b.featured) - Number(a.featured));
  }
}

function SortMenu({
  value,
  onChange,
}: {
  value: SortKey;
  onChange: (value: SortKey) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const current = sortOptions.find((o) => o.value === value) ?? sortOptions[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex items-center gap-3 rounded-full border-2 border-mauve-deep/60 bg-white px-5 py-2.5 shadow-soft transition-colors hover:border-mauve-deep"
      >
        <span className="text-[0.65rem] uppercase tracking-[0.2em] text-taupe">
          Sort
        </span>
        <span className="h-3.5 w-px bg-ink/15" />
        <span className="font-serif text-lg italic leading-none text-ink">
          {current.label}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
          className={`shrink-0 text-ink-soft transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Sort products"
          className="animate-menu-in absolute right-0 top-[calc(100%+0.6rem)] z-30 w-64 overflow-hidden rounded-2xl border border-ink/10 bg-white py-2 shadow-soft"
        >
          <li className="px-4 pb-1.5 pt-1 text-[0.6rem] uppercase tracking-[0.25em] text-taupe">
            Sort by
          </li>
          {sortOptions.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                role="option"
                aria-selected={o.value === value}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
                  o.value === value
                    ? "bg-rose text-mauve-deep"
                    : "text-ink-soft hover:bg-rose hover:text-ink"
                }`}
              >
                <span>{o.label}</span>
                {o.value === value && (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M2.5 7.5 5.5 10.5 11.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ShopClient({
  products,
  collections,
  initialCollection,
}: {
  products: Product[];
  collections: Collection[];
  initialCollection?: string;
}) {
  const router = useRouter();
  const validInitial =
    initialCollection && collections.some((c) => c.slug === initialCollection)
      ? initialCollection
      : "all";

  const [collection, setCollection] = useState(validInitial);
  const [sort, setSort] = useState<SortKey>("featured");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  useEffect(() => {
    setCollection(validInitial);
  }, [validInitial]);

  useEffect(() => {
    setPage(1);
  }, [collection, sort, query]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchesCollection =
        collection === "all" || p.collectionSlug === collection;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q);
      return matchesCollection && matchesQuery;
    });
    list = sortProducts(list, sort);
    return list;
  }, [collection, sort, query, products]);
  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const selectCollection = (slug: string) => {
    setCollection(slug);
    router.replace(
      slug === "all" ? "/collections" : `/collections?collection=${slug}`,
      { scroll: false },
    );
  };

  const activeCollection =
    collection === "all"
      ? null
      : (collections.find((c) => c.slug === collection) ?? null);

  return (
    <div>
      <div className="flex flex-col gap-4 border-y border-ink/10 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <label className="sr-only" htmlFor="shop-search">
            Search products
          </label>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
            className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-taupe"
          >
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5 14 14" strokeLinecap="round" />
          </svg>
          <input
            id="shop-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dresses, collections…"
            className="input-field w-full rounded-full border-2 border-mauve-deep/60 py-3.5 pl-12 pr-11 text-[0.95rem]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-4 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-taupe transition-colors hover:bg-rose hover:text-mauve-deep"
            >
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M2 2l8 8M10 2l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>

        <SortMenu value={sort} onChange={setSort} />
      </div>

          {activeCollection?.outOfStock && (
            <div className="mt-6 rounded-sm border border-mauve-deep bg-rose/50 px-6 py-4 text-sm font-medium text-mauve-deep">
              This collection is currently out of stock.
            </div>
          )}

          {activeCollection?.description && (
        <div className="mt-6 rounded-sm border border-mauve bg-rose/40 px-6 py-5">
          <p className="eyebrow">{activeCollection.name}</p>
          <div className="mt-3">
            {activeCollection.description
              .split(/\n{2,}/)
              .filter((para) => para.trim())
              .map((para, i) => (
                <p
                  key={i}
                  className={`whitespace-pre-line text-sm leading-relaxed text-ink-soft${
                    i > 0 ? " mt-3" : ""
                  }`}
                >
                  {para.trim()}
                </p>
              ))}
          </div>
        </div>
      )}

      <div
        className="mt-5 flex flex-wrap items-center gap-3"
        aria-live="polite"
      >
        <p className="text-xs uppercase tracking-[0.2em] text-taupe">
          {visible.length} {visible.length === 1 ? "piece" : "pieces"}
        </p>
        {activeCollection && (
          <button
            type="button"
            onClick={() => selectCollection("all")}
            className="flex items-center gap-2 rounded-full border border-mauve-deep bg-mauve-deep px-3.5 py-1.5 text-[0.65rem] uppercase tracking-[0.16em] text-white transition-colors hover:bg-ink"
          >
            {activeCollection.name}
            <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M2 2l8 8M10 2l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="mt-10 rounded-sm border border-dashed border-mauve/60 bg-rose/40 px-6 py-14 text-center">
          <p className="font-serif text-2xl text-ink">Nothing matches your filters</p>
          <p className="mt-2 text-sm text-ink-soft">
            Try another collection or clear your search.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              selectCollection("all");
            }}
            className="link-underline mt-6 inline-block text-ink"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <h2 className="sr-only">Products</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {paginated.map((product, i) => (
              <ProductCard
                key={product.slug}
                product={product}
                priority={i < 4}
                infoStyle="inside"
                nameCentered
              />
            ))}
          </div>
          {totalPages > 1 && (
            <nav aria-label="Collection pages" className="mt-10 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="rounded-full border border-mauve-deep/60 px-4 py-2 text-xs uppercase tracking-[0.15em] text-ink disabled:opacity-30"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  aria-current={currentPage === pageNumber ? "page" : undefined}
                  className={`h-9 min-w-9 rounded-full border text-xs ${
                    currentPage === pageNumber
                      ? "border-mauve-deep bg-mauve-deep text-white"
                      : "border-mauve-deep/50 text-ink hover:bg-rose"
                  }`}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="rounded-full border border-mauve-deep/60 px-4 py-2 text-xs uppercase tracking-[0.15em] text-ink disabled:opacity-30"
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
