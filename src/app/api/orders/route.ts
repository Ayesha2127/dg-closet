import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  createOrder,
  findOrderByIdempotency,
  isRateLimited,
  validateOrderInput,
  type OrderInput,
  type OrderRecord,
} from "@/lib/orders";
import { IdempotencyConflictError } from "@/lib/server/idempotency";
import { getClientRateLimitKey } from "@/lib/server/client-ip";
import { rateLimit } from "@/lib/server/rate-limit";
import { queueAndProcessOrderEvent } from "@/lib/server/event-outbox";
import { exceedsContentLength } from "@/lib/server/request-limits";

export const runtime = "nodejs";

function orderResponse(order: OrderRecord, duplicate: boolean): NextResponse {
  return NextResponse.json(
    {
      ok: true,
      duplicate,
      orderNumber: order.orderNumber,
      status: order.status,
      createdAt: order.createdAt,
      total: order.total,
      items: order.items,
      subtotal: order.subtotal,
      deliveryCharge: order.deliveryCharge,
      paymentMethod: order.payment.method,
    },
    { status: duplicate ? 200 : 201 },
  );
}

export async function POST(request: Request) {
  const clientKey = getClientRateLimitKey(request, "order-create");
  if (
    (await rateLimit("order-create:global", 200, 10 * 60_000)) ||
    (await isRateLimited(clientKey))
  ) {
    return NextResponse.json(
      { error: "Too many orders from this device. Please try again later." },
      { status: 429 },
    );
  }

  if (exceedsContentLength(request, 6 * 1024 * 1024)) {
    return NextResponse.json({ error: "The uploaded request is too large." }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const rawItems = form.get("items");
  let items: OrderInput["items"];
  try {
    items = JSON.parse(String(rawItems ?? "[]"));
  } catch {
    return NextResponse.json({ error: "Invalid cart payload." }, { status: 400 });
  }

  const proof = form.get("proof");
  const input: OrderInput = {
    idempotencyKey: String(form.get("idempotencyKey") ?? ""),
    fullName: String(form.get("fullName") ?? ""),
    email: String(form.get("email") ?? ""),
    phone: String(form.get("phone") ?? ""),
    address: String(form.get("address") ?? ""),
    city: String(form.get("city") ?? ""),
    instructions: String(form.get("instructions") ?? "") || undefined,
    paymentMethod: String(form.get("paymentMethod") ?? ""),
    items,
    proof: proof instanceof File ? proof : (null as unknown as File),
  };

  const emailKey = crypto
    .createHash("sha256")
    .update(input.email.trim().toLowerCase())
    .digest("hex");
  if (input.email.trim() && (await rateLimit(`order-create:email:${emailKey}`, 5, 10 * 60_000))) {
    return NextResponse.json(
      { error: "Too many orders for this email. Please try again later." },
      { status: 429 },
    );
  }

  try {
    const replay = await findOrderByIdempotency(input);
    if (replay) return orderResponse(replay, true);
  } catch (err) {
    if (err instanceof IdempotencyConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }

  const problem = await validateOrderInput(input);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 });
  }

  try {
    const { order, duplicate } = await createOrder(input);
    if (!duplicate) {
      try {
        await queueAndProcessOrderEvent(order.orderNumber, {
          type: "order_created",
          queuedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error("Order saved; notification work queued for retry:", err);
      }
    }
    return orderResponse(order, duplicate);
  } catch (err) {
    if (err instanceof IdempotencyConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("Order creation failed:", err);
    return NextResponse.json(
      { error: "We could not save your order. Please try again." },
      { status: 500 },
    );
  }
}
