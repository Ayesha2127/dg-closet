import { NextResponse } from "next/server";
import { safeRevalidateTag } from "@/lib/server/revalidate";
import { requirePermission } from "@/lib/server/session";
import { getCatalog, type ProductInput } from "@/lib/catalog";
import { CatalogError } from "@/lib/catalog/errors";
import { mergeProductInput } from "@/lib/catalog/product-input";
import { validateProductInput } from "@/lib/catalog/validate";
import { appendAudit } from "@/lib/server/audit";
import { rateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: Params) {
  const auth = await requirePermission("products.manage");
  if (auth instanceof NextResponse) return auth;

  const { slug } = await params;
  const product = await getCatalog().getProduct(slug, { includeUnpublished: true });
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  return NextResponse.json({ product });
}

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
  let body: Partial<ProductInput> & { newCollectionName?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (body.newCollectionName !== undefined) {
    return NextResponse.json(
      { error: "Create collections from Admin → Collections before assigning a product." },
      { status: 400 },
    );
  }

  const catalog = getCatalog();
  const existing = await catalog.getProduct(slug, { includeUnpublished: true });
  if (!existing) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const merged = mergeProductInput(existing, body);
  const problem = validateProductInput(merged);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 });
  }

  try {
    const product = await catalog.updateProduct(slug, merged);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    try {
      await appendAudit({
        actor: auth.user,
        action: "product.updated",
        target: product.slug,
        meta: {
          previousSlug: existing.slug,
          name: product.name,
          changedFields: Object.keys(body).filter((key) => key !== "newCollectionName"),
        },
      });
    } catch (err) {
      console.error("Product updated but audit append failed:", err);
    }
    safeRevalidateTag("catalog");
    return NextResponse.json({ ok: true, product });
  } catch (err) {
    if (err instanceof CatalogError) {
      return NextResponse.json(
        { error: err.message, code: err.code, ...(err.details ?? {}) },
        { status: err.status },
      );
    }
    console.error("Product update failed:", err);
    return NextResponse.json({ error: "Could not update product." }, { status: 500 });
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
  const existing = await catalog.getProduct(slug, { includeUnpublished: true });
  if (!existing) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const deleted = await catalog.deleteProduct(slug);
  if (!deleted) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  try {
    await appendAudit({
      actor: auth.user,
      action: "product.deleted",
      target: slug,
      meta: { name: existing.name, collection: existing.collectionSlug },
    });
  } catch (err) {
    console.error("Product deleted but audit append failed:", err);
  }
  safeRevalidateTag("catalog");

  return NextResponse.json({ ok: true });
}
