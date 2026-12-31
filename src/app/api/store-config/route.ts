import { NextResponse } from "next/server";
import { readStoreConfig } from "@/lib/server/store-config";
import { toPublicConfig } from "@/config/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public store settings needed by the storefront. Bank instructions are served separately to checkout. */
export async function GET() {
  const cfg = await readStoreConfig();
  return NextResponse.json(toPublicConfig(cfg, { includePaymentMethods: false }));
}
