"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { isValidCatalogSlug, slugify } from "@/lib/catalog/types";

type Collection = {
  slug: string;
  name: string;
  homeFeatured?: boolean;
  outOfStock?: boolean;
  coverImage: string;
  description: string | null;
};

export default function CollectionManager({
  collections,
  productCounts,
}: {
  collections: Collection[];
  productCounts: Record<string, number>;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [creating, setCreating] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createSlug, setCreateSlug] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createCoverImage, setCreateCoverImage] = useState("");
  const [createHomeFeatured, setCreateHomeFeatured] = useState(false);
  const [createOutOfStock, setCreateOutOfStock] = useState(false);
  const [createSlugTouched, setCreateSlugTouched] = useState(false);

  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCoverImage, setEditCoverImage] = useState("");
  const [editHomeFeatured, setEditHomeFeatured] = useState(false);
  const [editOutOfStock, setEditOutOfStock] = useState(false);

  useEffect(() => {
    if (!createSlugTouched) setCreateSlug(slugify(createName));
  }, [createName, createSlugTouched]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return collections;
    return collections.filter(
      (c) => c.name.toLowerCase().includes(query) || c.slug.toLowerCase().includes(query),
    );
  }, [collections, search]);

  const call = async (
    url: string,
    method: string,
    body?: Record<string, unknown>,
  ): Promise<{ ok: boolean; collection?: Collection }> => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        collection?: Collection;
      };
      if (!res.ok) {
        setError(data.error ?? "Action failed.");
        return { ok: false };
      }
      router.refresh();
      return { ok: true, collection: data.collection };
    } catch {
      setError("Network error — please try again.");
      return { ok: false };
    } finally {
      setBusy(false);
    }
  };

  const resetCreate = () => {
    setCreating(false);
    setCreateName("");
    setCreateSlug("");
    setCreateDescription("");
    setCreateCoverImage("");
    setCreateHomeFeatured(false);
    setCreateOutOfStock(false);
    setCreateSlugTouched(false);
    setError(null);
  };

  const submitCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = createName.trim();
    const slug = createSlug.trim() || slugify(name);
    if (name.length < 2 || name.length > 60) {
      setError("Collection name must be 2–60 characters.");
      return;
    }
    if (!isValidCatalogSlug(slug)) {
      setError("Enter a valid slug using English letters, numbers and hyphens.");
      return;
    }
    const result = await call("/api/admin/collections", "POST", {
      name,
      slug,
      homeFeatured: createHomeFeatured,
      outOfStock: createOutOfStock,
      description: createDescription.trim() || null,
      coverImage: createCoverImage.trim() || "",
    });
    if (result.ok) {
      toast.success(`Collection “${name}” created`);
      resetCreate();
    }
  };

  const startEdit = (collection: Collection) => {
    setEditingSlug(collection.slug);
    setEditName(collection.name);
    setEditSlug(collection.slug);
    setEditDescription(collection.description ?? "");
    setEditCoverImage(collection.coverImage ?? "");
    setEditHomeFeatured(collection.homeFeatured ?? false);
    setEditOutOfStock(collection.outOfStock ?? false);
    setError(null);
  };

  const submitEdit = async (collection: Collection) => {
    const name = editName.trim();
    const slug = editSlug.trim() || slugify(name);
    if (name.length < 2 || name.length > 60) {
      setError("Collection name must be 2–60 characters.");
      return;
    }
    if (!isValidCatalogSlug(slug)) {
      setError("Enter a valid slug using English letters, numbers and hyphens.");
      return;
    }
    const result = await call(
      `/api/admin/collections/${encodeURIComponent(collection.slug)}`,
      "PATCH",
      {
        name,
        slug,
        homeFeatured: editHomeFeatured,
        outOfStock: editOutOfStock,
        description: editDescription.trim() || null,
        coverImage: editCoverImage.trim() || "",
      },
    );
    if (result.ok) {
      setEditingSlug(null);
      toast.success(`Collection “${name}” updated`);
    }
  };

  const remove = async (collection: Collection) => {
    const count = productCounts[collection.slug] ?? 0;
    if (count > 0) {
      toast.error(
        `“${collection.name}” still has ${count} product${count === 1 ? "" : "s"} — move them first.`,
      );
      return;
    }
    const ok = await confirm({
      title: `Delete “${collection.name}”?`,
      message:
        "Only the empty collection is removed. No products will be deleted.",
      confirmLabel: "Delete collection",
      destructive: true,
    });
    if (!ok) return;
    const result = await call(
      `/api/admin/collections/${encodeURIComponent(collection.slug)}`,
      "DELETE",
    );
    if (result.ok) toast.success(`Collection “${collection.name}” deleted`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-sm border border-ink/10 bg-white p-5">
        <div>
          <h2 className="font-serif text-xl text-ink">Manage collections</h2>
          <p className="mt-1 text-sm text-ink-soft">
            {collections.length} collection{collections.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <label htmlFor="collection-search" className="sr-only">Search collections</label>
          <input
            id="collection-search"
            className="input-field w-full sm:w-56"
            placeholder="Search collections"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="button" onClick={() => setCreating(true)} className="btn-primary">
            Add New Collection
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-sm border border-[#a4433f]/40 bg-[#a4433f]/10 p-3 text-sm text-[#a4433f]">
          {error}
        </p>
      )}

      {creating && (
        <form onSubmit={submitCreate} className="rounded-sm border border-ink/10 bg-white p-5">
          <h3 className="font-serif text-xl text-ink">New collection</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-collection-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Collection name *
              </label>
              <input
                id="new-collection-name"
                className="input-field"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                maxLength={60}
                required
              />
            </div>
            <div>
              <label htmlFor="new-collection-slug" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Slug *
              </label>
              <input
                id="new-collection-slug"
                className="input-field font-mono"
                value={createSlug}
                onChange={(e) => {
                  setCreateSlugTouched(true);
                  setCreateSlug(slugify(e.target.value));
                }}
                maxLength={60}
                required
              />
              <p className="mt-1 text-xs text-taupe">
                Generated from the name and editable. Use English letters or numbers.
              </p>
            </div>
            <div>
              <label htmlFor="new-collection-cover" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Cover image URL
              </label>
              <input
                id="new-collection-cover"
                className="input-field"
                value={createCoverImage}
                onChange={(e) => setCreateCoverImage(e.target.value)}
                placeholder="/collection/example/cover.jpg"
              />
            </div>
            <div>
              <label htmlFor="new-collection-description" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Description
              </label>
              <input
                id="new-collection-description"
                className="input-field"
                value={createDescription}
                onChange={(e) => setCreateDescription(e.target.value)}
                maxLength={2000}
              />
            </div>
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={createHomeFeatured}
              onChange={(e) => setCreateHomeFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#8b5f77]"
            />
            Show in the Featured Collection homepage section
          </label>
          <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={createOutOfStock}
              onChange={(e) => setCreateOutOfStock(e.target.checked)}
              className="h-4 w-4 accent-[#8b5f77]"
            />
            Collection out of stock
          </label>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className="btn-primary disabled:opacity-50">
              {busy ? "Saving…" : "Save collection"}
            </button>
            <button type="button" onClick={resetCreate} className="btn-outline">
              Cancel
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-sm border border-dashed border-mauve/60 bg-rose/30 p-10 text-center">
          <p className="font-serif text-xl text-ink">
            {collections.length === 0 ? "No collections yet" : "No matching collections"}
          </p>
          {collections.length === 0 && (
            <p className="mt-2 text-sm text-ink-soft">
              Use “Add New Collection” to create the first one.
            </p>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-ink/10 overflow-hidden rounded-sm border border-ink/10 bg-white">
          {filtered.map((collection) => {
            const count = productCounts[collection.slug] ?? 0;
            const isEditing = editingSlug === collection.slug;
            return (
              <li key={collection.slug} className="p-4 sm:p-5">
                {isEditing ? (
                  <div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`edit-name-${collection.slug}`} className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-ink">
                          Collection name
                        </label>
                        <input
                          id={`edit-name-${collection.slug}`}
                          className="input-field"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          maxLength={60}
                        />
                      </div>
                      <div>
                        <label htmlFor={`edit-slug-${collection.slug}`} className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-ink">
                          Slug
                        </label>
                        <input
                          id={`edit-slug-${collection.slug}`}
                          className="input-field font-mono"
                          value={editSlug}
                          onChange={(e) => setEditSlug(slugify(e.target.value))}
                          maxLength={60}
                        />
                      </div>
                      <div>
                        <label htmlFor={`edit-cover-${collection.slug}`} className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-ink">
                          Cover image URL
                        </label>
                        <input
                          id={`edit-cover-${collection.slug}`}
                          className="input-field"
                          value={editCoverImage}
                          onChange={(e) => setEditCoverImage(e.target.value)}
                        />
                      </div>
                      <div>
                        <label htmlFor={`edit-description-${collection.slug}`} className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-ink">
                          Description
                        </label>
                        <input
                          id={`edit-description-${collection.slug}`}
                          className="input-field"
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          maxLength={2000}
                        />
                      </div>
                    </div>
                    <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-ink">
                      <input
                        type="checkbox"
                        checked={editHomeFeatured}
                        onChange={(e) => setEditHomeFeatured(e.target.checked)}
                        className="h-4 w-4 accent-[#8b5f77]"
                      />
                      Show in the Featured Collection homepage section
                    </label>
                    <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-ink">
                      <input
                        type="checkbox"
                        checked={editOutOfStock}
                        onChange={(e) => setEditOutOfStock(e.target.checked)}
                        className="h-4 w-4 accent-[#8b5f77]"
                      />
                      Collection out of stock
                    </label>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button type="button" disabled={busy} onClick={() => void submitEdit(collection)} className="btn-primary disabled:opacity-50">
                        Save changes
                      </button>
                      <button type="button" onClick={() => setEditingSlug(null)} className="btn-outline">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-sm bg-ivory-deep">
                      {collection.coverImage ? (
                        <Image
                          src={collection.coverImage}
                          alt=""
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex h-full items-center justify-center text-xs text-taupe">No image</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">{collection.name}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.12em] text-taupe">
                        /{collection.slug} · {count} product{count === 1 ? "" : "s"}
                        {count === 0 && " · empty"}
                        {collection.outOfStock && " · out of stock"}
                      </p>
                      {collection.description && (
                        <p className="mt-2 line-clamp-2 text-sm text-ink-soft">
                          {collection.description}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-4">
                      <button type="button" disabled={busy} onClick={() => startEdit(collection)} className="text-xs uppercase tracking-[0.15em] text-ink-soft hover:text-ink disabled:opacity-50">
                        Edit
                      </button>
                      <button type="button" disabled={busy} onClick={() => void remove(collection)} className="text-xs uppercase tracking-[0.15em] text-ink-soft hover:text-[#a4433f] disabled:opacity-50">
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
