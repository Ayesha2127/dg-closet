import { NextResponse } from "next/server";
import { safeRevalidateTag } from "@/lib/server/revalidate";
import { requirePermission } from "@/lib/server/session";
import { getCatalog } from "@/lib/catalog";
import { CatalogError } from "@/lib/catalog/errors";
import {
  resolveCollectionSlug,
  validateCollectionInput,
} from "@/lib/catalog/validate";
import { appendAudit } from "@/lib/server/audit";
import { rateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const auth = await requirePermission("products.manage");
  if (auth instanceof NextResponse) return auth;

  if (await rateLimit(`admin-catalog:${auth.user.id}`, 30, 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 },
    );
  }

  const { slug } = await params;
  let body: {
    name?: unknown;
    slug?: unknown;
    homeFeatured?: unknown;
    outOfStock?: unknown;
    description?: unknown;
    coverImage?: unknown;
    coverVideo?: unknown;
  };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const catalog = getCatalog();
  const existing = (await catalog.listCollections()).find(
    (c) => c.slug === slug || Boolean(c.legacySlugs?.includes(slug)),
  );
  if (!existing) {
    return NextResponse.json({ error: "Collection not found." }, { status: 404 });
  }

  const name = body.name === undefined ? undefined : typeof body.name === "string" ? body.name.trim() : "";
  const explicitSlug = body.slug === undefined ? undefined : typeof body.slug === "string" ? body.slug.trim() : "";
  const description =
    body.description === undefined
      ? undefined
      : body.description === null
        ? null
        : typeof body.description === "string"
          ? body.description.trim() || null
          : undefined;
  const coverImage =
    body.coverImage === undefined
      ? undefined
      : typeof body.coverImage === "string"
        ? body.coverImage.trim() || ""
        : undefined;
  const coverVideo =
    body.coverVideo === undefined
      ? undefined
      : body.coverVideo === null
        ? null
        : typeof body.coverVideo === "string"
          ? body.coverVideo.trim() || null
          : undefined;
  const homeFeatured = typeof body.homeFeatured === "boolean" ? body.homeFeatured : undefined;
  const outOfStock = typeof body.outOfStock === "boolean" ? body.outOfStock : undefined;

  const nextName = name ?? existing.name;
  const nextSlug =
    explicitSlug !== undefined
      ? resolveCollectionSlug(nextName, explicitSlug)
      : existing.slug;

  const problem = validateCollectionInput(
    {
      name: nextName,
      slug: nextSlug ?? "",
      homeFeatured,
      outOfStock,
      description,
      coverImage,
      coverVideo,
    },
    { partial: true },
  );
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  if (!nextSlug) {
    return NextResponse.json(
      { error: "A valid slug could not be generated. Please enter one using English letters or numbers." },
      { status: 400 },
    );
  }

  try {
    const updated = await catalog.updateCollection(existing.slug, {
      name: nextName,
      slug: nextSlug,
      homeFeatured,
      outOfStock,
      description,
      coverImage,
      coverVideo,
    });
    if (!updated) {
      return NextResponse.json({ error: "Collection not found." }, { status: 404 });
    }
    try {
      await appendAudit({
        actor: auth.user,
        action: "collection.updated",
        target: updated.slug,
        meta: { previousSlug: existing.slug, previousName: existing.name, name: updated.name },
      });
    } catch (err) {
      console.error("Collection updated but audit append failed:", err);
    }
    safeRevalidateTag("catalog");
    return NextResponse.json({ ok: true, collection: updated });
  } catch (err) {
    if (err instanceof CatalogError) {
      return NextResponse.json(
        { error: err.message, code: err.code, ...(err.details ?? {}) },
        { status: err.status },
      );
    }
    console.error("Collection update failed:", err);
    return NextResponse.json({ error: "Could not update the collection." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requirePermission("products.manage");
  if (auth instanceof NextResponse) return auth;

  if (await rateLimit(`admin-catalog:${auth.user.id}`, 30, 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 },
    );
  }

  const { slug } = await params;
  const catalog = getCatalog();
  const existing = (await catalog.listCollections()).find(
    (c) => c.slug === slug || Boolean(c.legacySlugs?.includes(slug)),
  );
  if (!existing) {
    return NextResponse.json({ error: "Collection not found." }, { status: 404 });
  }

  try {
    const deleted = await catalog.deleteCollection(existing.slug);
    if (!deleted) {
      return NextResponse.json({ error: "Collection not found." }, { status: 404 });
    }
  } catch (err) {
    if (err instanceof CatalogError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          ...(err.details ?? {}),
        },
        { status: err.status },
      );
    }
    console.error("Collection deletion failed:", err);
    return NextResponse.json({ error: "Could not delete the collection." }, { status: 500 });
  }

  try {
    await appendAudit({
      actor: auth.user,
      action: "collection.deleted",
      target: existing.slug,
      meta: { name: existing.name },
    });
  } catch (err) {
    console.error("Collection deleted but audit append failed:", err);
  }
  safeRevalidateTag("catalog");

  return NextResponse.json({ ok: true });
}
