import crypto from "crypto";
import { NextResponse } from "next/server";
import { lookupOrder } from "@/lib/orders";
import { rateLimit } from "@/lib/server/admin";
import { getClientRateLimitKey } from "@/lib/server/client-ip";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const clientKey = getClientRateLimitKey(request, "order-lookup");
  if (
    (await rateLimit("order-lookup:global", 200, 60_000)) ||
    (await rateLimit(clientKey, 10, 60_000))
  ) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a minute and try again." },
      { status: 429 },
    );
  }

  let body: { orderNumber?: unknown; email?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";

  if (!/^DG-\d{8}-\d{4,6}$/.test(orderNumber.toUpperCase())) {
    return NextResponse.json(
      { error: "Please enter a valid order number (e.g. DG-20261212-1234)." },
      { status: 400 },
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const pairKey = crypto
    .createHash("sha256")
    .update(`${orderNumber.toUpperCase()}|${email.toLowerCase()}`)
    .digest("hex");
  if (await rateLimit(`order-lookup:pair:${pairKey}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a minute and try again." },
      { status: 429 },
    );
  }

  const order = await lookupOrder(orderNumber, email);
  if (!order) {
    return NextResponse.json(
      { error: "No order matches those details. Please check and try again." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    ok: true,
    order: {
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      status: order.status,
      statusHistory: order.statusHistory.map((e) => ({
        status: e.status,
        at: e.at,
      })),
      items: order.items,
      subtotal: order.subtotal,
      deliveryCharge: order.deliveryCharge,
      total: order.total,
      payment: { method: order.payment.method, status: order.payment.status },
      courier: order.courier,
      city: order.customer.city,
    },
  });
}
