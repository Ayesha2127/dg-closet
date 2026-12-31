import { NextResponse } from "next/server";
import { readStoreConfig } from "@/lib/server/store-config";
import { toCheckoutPaymentConfig } from "@/config/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Customer-facing bank-transfer instructions used by the checkout flow. */
export async function GET() {
  const cfg = await readStoreConfig();
  return NextResponse.json(toCheckoutPaymentConfig(cfg), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
