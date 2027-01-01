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

export async function GET() {
  const auth = await requirePermission("products.manage");
  if (auth instanceof NextResponse) return auth;

  const catalog = getCatalog();
  const [collections, products] = await Promise.all([
    catalog.listCollections(),
    catalog.listProducts({ includeUnpublished: true }),
  ]);
  return NextResponse.json({
    collections: collections.map((collection) => ({
      ...collection,
      productCount: products.filter((p) => p.collectionSlug === collection.slug).length,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requirePermission("products.manage");
  if (auth instanceof NextResponse) return auth;

  if (await rateLimit(`admin-catalog:${auth.user.id}`, 30, 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 },
    );
  }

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

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const explicitSlug = typeof body.slug === "string" ? body.slug.trim() : "";
  const slug = resolveCollectionSlug(name, explicitSlug || undefined);
  const description =
    body.description === undefined
      ? undefined
      : body.description === null
        ? null
        : typeof body.description === "string"
          ? body.description.trim() || null
          : undefined;
  const coverImage =
    typeof body.coverImage === "string" ? body.coverImage.trim() || "" : undefined;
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

  const problem = validateCollectionInput(
    { name, slug: explicitSlug || undefined, description, coverImage, coverVideo, homeFeatured, outOfStock },
    { partial: false },
  );
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  if (!slug) {
    return NextResponse.json(
      { error: "A valid slug could not be generated. Please enter one using English letters or numbers." },
      { status: 400 },
    );
  }

  try {
    const collection = await getCatalog().createCollection({
      name,
      slug,
      homeFeatured,
      outOfStock,
      description,
      coverImage,
      coverVideo,
    });
    try {
      await appendAudit({
        actor: auth.user,
        action: "collection.created",
        target: collection.slug,
        meta: { name: collection.name },
      });
    } catch (err) {
      console.error("Collection created but audit append failed:", err);
    }
    safeRevalidateTag("catalog");
    return NextResponse.json({ ok: true, collection }, { status: 201 });
  } catch (err) {
    if (err instanceof CatalogError) {
      return NextResponse.json(
        { error: err.message, code: err.code, ...(err.details ?? {}) },
        { status: err.status },
      );
    }
    console.error("Collection creation failed:", err);
    return NextResponse.json({ error: "Could not create the collection." }, { status: 500 });
  }
}
