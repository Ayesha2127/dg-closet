import { NextResponse } from "next/server";
import { safeRevalidateTag } from "@/lib/server/revalidate";
import { getSessionUser, requirePermission } from "@/lib/server/session";
import { findOrder, updateOrder, type OrderStatus } from "@/lib/orders";
import { appendAudit } from "@/lib/server/audit";
import { rateLimit } from "@/lib/server/rate-limit";
import {
  applyPaymentDecision,
  PaymentDecisionError,
  type PaymentDecisionOutcome,
} from "@/lib/server/payment";
import { parseSafeHttpUrl } from "@/lib/server/url-safety";
import {
  cancelOrderWithStockRestoration,
  OrderCancellationError,
} from "@/lib/server/order-inventory";
import { queueAndProcessOrderEvent } from "@/lib/server/event-outbox";

export const runtime = "nodejs";

type Params = { params: Promise<{ orderNumber: string }> };

export async function GET(_request: Request, { params }: Params) {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;

  const { orderNumber } = await params;
  const order = await findOrder(orderNumber);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({
    order: {
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      status: order.status,
      statusHistory: order.statusHistory,
      internalNotes: order.internalNotes ?? [],
      customer: order.customer,
      items: order.items,
      subtotal: order.subtotal,
      deliveryCharge: order.deliveryCharge,
      total: order.total,
      payment: {
        method: order.payment.method,
        status: order.payment.status,
        hasProof: Boolean(order.payment.proofFile),
      },
      courier: order.courier,
    },
  });
}

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  payment_pending_verification: ["cancelled"],
  payment_rejected: ["cancelled"],
  payment_verified: ["confirmed", "cancelled"],
  confirmed: ["dispatched", "cancelled"],
  dispatched: ["delivered"],
  delivered: [],
  cancelled: [],
};

export async function PATCH(request: Request, { params }: Params) {
  const sessionAuth = await getSessionUser();
  if (!sessionAuth) {
    return NextResponse.json(
      { error: "Not authenticated. Activate this device first." },
      { status: 401 },
    );
  }
  if (await rateLimit(`admin-orders:${sessionAuth.user.id}`, 60, 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 },
    );
  }

  const { orderNumber } = await params;

  let body: {
    action?: string;
    note?: string;
    status?: string;
    courier?: { name?: string; trackingNumber?: string; trackingUrl?: string };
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

  const action = body.action ?? "";

  if (action === "verify_payment" || action === "reject_payment") {
    const auth = await requirePermission("payment.verify");
    if (auth instanceof NextResponse) return auth;
    if (body.note !== undefined && typeof body.note !== "string") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const outcome: PaymentDecisionOutcome =
      action === "verify_payment" ? "verified" : "rejected";
    try {
      const decision = await applyPaymentDecision({
        orderNumber,
        outcome,
        actor: auth.user,
        note: body.note,
      });
      if (decision.changed) {
        safeRevalidateTag("catalog");
        const deductions = (decision.order.stockLedger ?? []).filter(
          (entry) => entry.type === "deduction",
        );
        if (deductions.length > 0) {
          try {
            await appendAudit({
              actor: auth.user,
              action: "inventory.stock_deducted",
              target: decision.order.orderNumber,
              meta: {
                movements: deductions.map((entry) => ({
                  productSlug: entry.productSlug,
                  variantId: entry.variantId,
                  size: entry.size,
                  color: entry.color,
                  quantity: entry.quantity,
                  previousQuantity: entry.previousQuantity,
                  newQuantity: entry.newQuantity,
                })),
              },
            });
          } catch (err) {
            console.error("Stock deduction audit failed:", err);
          }
        }
        try {
          await queueAndProcessOrderEvent(decision.order.orderNumber, {
            type: "payment_decision",
            actor: auth.user,
            outcome,
            note: body.note,
            queuedAt: new Date().toISOString(),
          });
        } catch (err) {
          console.error("Payment decision saved; notification work queued for retry:", err);
        }
      }
      return NextResponse.json({
        ok: true,
        status: decision.order.status,
        duplicate: !decision.changed,
      });
    } catch (err) {
      if (err instanceof PaymentDecisionError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      throw err;
    }
  }

  if (action === "set_status") {
    const auth = await requirePermission("orders.update");
    if (auth instanceof NextResponse) return auth;
    if (body.note !== undefined && typeof body.note !== "string") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const next = body.status as OrderStatus;
    if (next === "payment_verified" || next === "payment_rejected") {
      return NextResponse.json(
        { error: "Payment decisions require the dedicated payment verification action." },
        { status: 403 },
      );
    }
    if (!next || !(next in ALLOWED_TRANSITIONS)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const current = await findOrder(orderNumber);
    if (!current) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (!ALLOWED_TRANSITIONS[current.status].includes(next)) {
      return NextResponse.json(
        { error: `Cannot move from ${current.status} to ${next}.` },
        { status: 409 },
      );
    }
    if (next === "cancelled") {
      try {
        const cancelled = await cancelOrderWithStockRestoration({
          orderNumber,
          actor: auth.user,
          note: body.note,
        });
        if (cancelled.restocked) {
          safeRevalidateTag("catalog");
          const restorations = (cancelled.order.stockLedger ?? []).filter(
            (entry) => entry.type === "restoration",
          );
          try {
            await appendAudit({
              actor: auth.user,
              action: "inventory.stock_restored",
              target: cancelled.order.orderNumber,
              meta: {
                movements: restorations.map((entry) => ({
                  productSlug: entry.productSlug,
                  variantId: entry.variantId,
                  size: entry.size,
                  color: entry.color,
                  quantity: entry.quantity,
                  previousQuantity: entry.previousQuantity,
                  newQuantity: entry.newQuantity,
                })),
              },
            });
          } catch (err) {
            console.error("Stock restoration audit failed:", err);
          }
        }
        if (cancelled.changed) {
          try {
            await queueAndProcessOrderEvent(cancelled.order.orderNumber, {
              type: "status_change",
              actor: auth.user,
              status: "cancelled",
              note: body.note,
              queuedAt: new Date().toISOString(),
            });
          } catch (err) {
            console.error("Order cancelled; notification work queued for retry:", err);
          }
        }
        return NextResponse.json({
          ok: true,
          status: cancelled.order.status,
          restocked: cancelled.restocked,
          duplicate: !cancelled.changed,
        });
      } catch (err) {
        if (err instanceof OrderCancellationError) {
          return NextResponse.json({ error: err.message }, { status: err.status });
        }
        throw err;
      }
    }
    if (next === "confirmed" && current.payment.status !== "verified") {
      return NextResponse.json(
        { error: "Payment must be verified before the order can be confirmed." },
        { status: 409 },
      );
    }

    let trackingUrl: string | null = null;
    if (next === "dispatched") {
      const c = body.courier ?? {};
      if (
        !c.name?.trim() ||
        !c.trackingNumber?.trim() ||
        typeof c.name !== "string" ||
        typeof c.trackingNumber !== "string"
      ) {
        return NextResponse.json(
          { error: "Courier name and tracking number are required to dispatch." },
          { status: 400 },
        );
      }
      if (c.trackingUrl !== undefined && typeof c.trackingUrl !== "string") {
        return NextResponse.json({ error: "Invalid tracking URL." }, { status: 400 });
      }
      if (c.trackingUrl?.trim()) {
        trackingUrl = parseSafeHttpUrl(c.trackingUrl);
        if (!trackingUrl) {
          return NextResponse.json(
            { error: "Tracking URL must be a valid http:// or https:// URL." },
            { status: 400 },
          );
        }
      }
    }

    const updated = await updateOrder(orderNumber, (o) => {
      if (!ALLOWED_TRANSITIONS[o.status].includes(next)) {
        throw new Error(`Cannot move from ${o.status} to ${next}.`);
      }
      if (next === "confirmed" && o.payment.status !== "verified") {
        throw new Error("Payment must be verified before the order can be confirmed.");
      }
      o.status = next;
      if (next === "dispatched" && body.courier) {
        o.courier = {
          name: body.courier.name?.trim() || null,
          trackingNumber: body.courier.trackingNumber?.trim() || null,
          trackingUrl,
        };
      }
      o.statusHistory.push({ status: next, at: new Date().toISOString() });
      const statusNote = body.note?.trim();
      if (statusNote) {
        o.internalNotes = [
          ...(o.internalNotes ?? []),
          { at: new Date().toISOString(), by: auth.user.email, text: statusNote },
        ];
      }
      o.pendingEvents = [
        ...(o.pendingEvents ?? []),
        {
          type: "status_change",
          actor: auth.user,
          status: next,
          note: statusNote,
          queuedAt: new Date().toISOString(),
        },
      ];
    });
    if (!updated) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    try {
      await queueAndProcessOrderEvent(updated.orderNumber, {
        type: "status_change",
        actor: auth.user,
        status: next,
        note: body.note,
        queuedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error("Order status saved; notification work queued for retry:", err);
    }
    return NextResponse.json({ ok: true, status: updated.status });
  }

  if (action === "add_note") {
    const auth = await requirePermission("orders.update");
    if (auth instanceof NextResponse) return auth;
    if (typeof body.note !== "string" || !body.note.trim()) {
      return NextResponse.json({ error: "Note is empty." }, { status: 400 });
    }
    const note = body.note.trim();
    if (note.length > 1000) {
      return NextResponse.json({ error: "Note is too long." }, { status: 400 });
    }

    const updated = await updateOrder(orderNumber, (o) => {
      o.internalNotes = [
        ...(o.internalNotes ?? []),
        { at: new Date().toISOString(), by: auth.user.email, text: note },
      ];
    });
    if (!updated) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    try {
      await appendAudit({
        actor: auth.user,
        action: "order.note",
        target: orderNumber,
        meta: { note },
      });
    } catch (err) {
      console.error("Order note saved but audit append failed:", err);
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
