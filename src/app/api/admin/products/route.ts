import { NextResponse } from "next/server";
import { safeRevalidateTag } from "@/lib/server/revalidate";
import { requirePermission } from "@/lib/server/session";
import { getCatalog, type ProductInput } from "@/lib/catalog";
import { CatalogError } from "@/lib/catalog/errors";
import { validateProductInput } from "@/lib/catalog/validate";
import { appendAudit } from "@/lib/server/audit";
import { rateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requirePermission("products.manage");
  if (auth instanceof NextResponse) return auth;

  const catalog = getCatalog();
  const [products, collections] = await Promise.all([
    catalog.listProducts({ includeUnpublished: true }),
    catalog.listCollections(),
  ]);
  return NextResponse.json({ products, collections });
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
      { error: "Create collections from Admin → Collections before adding a product." },
      { status: 400 },
    );
  }

  const problem = validateProductInput(body);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 });
  }

  try {
    const product = await getCatalog().createProduct({
      ...body,
      name: body.name!.trim(),
      collectionSlug: body.collectionSlug!,
      slug: body.slug?.trim() || undefined,
      sku: body.sku === undefined ? undefined : body.sku,
      price: body.price === null || body.price === undefined ? null : Number(body.price),
      sizes: (body.sizes ?? []).map((s) => s.trim()).filter(Boolean),
      colors: (body.colors ?? []).map((c) => c.trim()).filter(Boolean),
      stock: Number(body.stock ?? 0),
      featured: Boolean(body.featured),
      published: body.published !== false,
      images: (body.images ?? []).filter((i) => typeof i === "string"),
      video: body.video ?? null,
      care: body.care ?? null,
      fabric: body.fabric ?? null,
      description: body.description ?? "",
    });
    try {
      await appendAudit({
        actor: auth.user,
        action: "product.created",
        target: product.slug,
        meta: { name: product.name, sku: product.sku ?? null, collection: product.collectionSlug },
      });
    } catch (err) {
      console.error("Product created but audit append failed:", err);
    }
    safeRevalidateTag("catalog");
    return NextResponse.json({ ok: true, product }, { status: 201 });
  } catch (err) {
    if (err instanceof CatalogError) {
      return NextResponse.json(
        { error: err.message, code: err.code, ...(err.details ?? {}) },
        { status: err.status },
      );
    }
    console.error("Product creation failed:", err);
    return NextResponse.json({ error: "Could not save product." }, { status: 500 });
  }
}
