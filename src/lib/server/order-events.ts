import { appendAudit } from "./audit";
import { createNotification, newOrderRecipients } from "./notifications";
import { sendEmail, subjects, templates, processPendingEmails } from "./email";
import { sendPushToAll } from "./push";
import { parseSafeHttpUrl } from "./url-safety";
import type { PublicAdminUser } from "./admin";
import type { OrderRecord, OrderStatus } from "@/lib/orders";
import { formatPrice } from "@/data/products";

const site = () => {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const safe = configured ? parseSafeHttpUrl(configured) : null;
  if (safe) return safe.replace(/\/+$/, "");
  return process.env.NODE_ENV === "production" ? "" : "http://localhost:3000";
};

const trackingUrl = (orderNumber: string) => {
  const base = site();
  return base ? `${base}/track?order=${encodeURIComponent(orderNumber)}` : "";
};

/** New order → audit + admin notifications + push + customer/admin emails. */
export async function recordOrderCreated(order: OrderRecord): Promise<void> {
  await appendAudit({
    actor: null,
    action: "order.created",
    target: order.orderNumber,
    meta: { total: order.total, items: order.items.length },
  });

  const recipients = await newOrderRecipients();

  if (recipients.some((r) => r.channels.dashboard)) {
    await createNotification({
      type: "new_order",
      title: "New order received",
      // Lock-screen safe: no customer names, addresses, emails or payment data.
      body: `Order ${order.orderNumber} · ${order.items.length} item${
        order.items.length === 1 ? "" : "s"
      } · awaiting payment verification`,
      orderNumber: order.orderNumber,
    });
  }

  await sendPushToAll({
    title: "New order received",
    body: `Order ${order.orderNumber} · ${order.items.length} item${
      order.items.length === 1 ? "" : "s"
    } · awaiting payment verification`,
    url: `/admin/orders/${order.orderNumber}`,
  });

  await sendEmail({
    event: "order_received",
    to: order.customer.email,
    subject: subjects.order_received(order.orderNumber),
    html: templates.orderReceived({
      customerName: order.customer.fullName,
      email: order.customer.email,
      orderNumber: order.orderNumber,
      orderDate: new Date(order.createdAt).toLocaleDateString("en-GB"),
      items: order.items.map(
        (i) => `${i.name} (${i.size}, ${i.color}) × ${i.qty}`,
      ),
      total: formatPrice(order.total),
      trackingUrl: trackingUrl(order.orderNumber),
    }),
    orderNumber: order.orderNumber,
    dedupeKey: `${order.orderNumber}:order_received`,
  });

  for (const r of recipients.filter((r) => r.channels.email)) {
    await sendEmail({
      event: "admin_new_order",
      to: r.email,
      subject: subjects.admin_new_order(order.orderNumber),
      html: templates.adminNewOrder(order.orderNumber, order.items.length),
      orderNumber: order.orderNumber,
      dedupeKey: `${order.orderNumber}:admin_new_order:${r.email}`,
    });
  }

  try {
    await processPendingEmails();
  } catch (err) {
    console.error("Pending email processing failed:", err);
  }
}

/** Admin verified/rejected payment → customer email + audit. */
export async function recordPaymentDecision(
  order: OrderRecord,
  actor: PublicAdminUser,
  outcome: "verified" | "rejected",
  note?: string,
): Promise<void> {
  await appendAudit({
    actor,
    action: outcome === "verified" ? "payment.verified" : "payment.rejected",
    target: order.orderNumber,
    meta: { note: note ?? null },
  });

  if (outcome === "verified") {
    await sendEmail({
      event: "order_confirmed",
      to: order.customer.email,
      subject: subjects.order_confirmed(order.orderNumber),
      html: templates.orderConfirmed({
        customerName: order.customer.fullName,
        orderNumber: order.orderNumber,
        orderDate: new Date(order.createdAt).toLocaleDateString("en-GB"),
        items: order.items.map(
          (i) => `${i.name} (${i.size}, ${i.color}) × ${i.qty}`,
        ),
        total: formatPrice(order.total),
        paymentStatus: "Received",
        trackingUrl: trackingUrl(order.orderNumber),
      }),
      orderNumber: order.orderNumber,
      dedupeKey: `${order.orderNumber}:order_confirmed`,
    });
  } else {
    await sendEmail({
      event: "payment_rejected",
      to: order.customer.email,
      subject: subjects.payment_rejected(order.orderNumber),
      html: templates.paymentRejected(order.orderNumber, note),
      orderNumber: order.orderNumber,
      dedupeKey: `${order.orderNumber}:payment_rejected`,
    });
  }

  try {
    await processPendingEmails();
  } catch (err) {
    console.error("Pending email processing failed:", err);
  }
}

/** Fulfilment status change → audit + dispatch/delivery emails. */
export async function recordStatusChange(
  order: OrderRecord,
  actor: PublicAdminUser,
  status: OrderStatus,
  note?: string,
): Promise<void> {
  await appendAudit({
    actor,
    action: "order.status_changed",
    target: order.orderNumber,
    meta: { status, note: note ?? null },
  });

  if (status === "confirmed") {
    await sendEmail({
      event: "order_confirmed",
      to: order.customer.email,
      subject: subjects.order_confirmed(order.orderNumber),
      html: templates.orderConfirmed({
        customerName: order.customer.fullName,
        orderNumber: order.orderNumber,
        orderDate: new Date(order.createdAt).toLocaleDateString("en-GB"),
        items: order.items.map(
          (i) => `${i.name} (${i.size}, ${i.color}) × ${i.qty}`,
        ),
        total: formatPrice(order.total),
        paymentStatus: "Received",
        trackingUrl: trackingUrl(order.orderNumber),
      }),
      orderNumber: order.orderNumber,
      dedupeKey: `${order.orderNumber}:order_confirmed`,
    });
  }

  if (status === "dispatched" && order.courier.name && order.courier.trackingNumber) {
    await sendPushToAll({
      title: "Order dispatched",
      body: `Order ${order.orderNumber} is on its way`,
      url: `/admin/orders/${order.orderNumber}`,
    });
    await sendEmail({
      event: "order_dispatched",
      to: order.customer.email,
      subject: subjects.order_dispatched(order.orderNumber),
      html: templates.orderDispatched(
        order.orderNumber,
        order.courier.name,
        order.courier.trackingNumber,
        order.courier.trackingUrl ?? undefined,
      ),
      orderNumber: order.orderNumber,
      dedupeKey: `${order.orderNumber}:order_dispatched`,
    });
  }

  if (status === "delivered") {
    await sendEmail({
      event: "order_delivered",
      to: order.customer.email,
      subject: subjects.order_delivered(order.orderNumber),
      html: templates.orderDelivered(order.orderNumber),
      orderNumber: order.orderNumber,
      dedupeKey: `${order.orderNumber}:order_delivered`,
    });
  }

  if (status === "cancelled") {
    await appendAudit({
      actor,
      action: "order.cancelled",
      target: order.orderNumber,
      meta: { note: note ?? null },
    });
  }

  try {
    await processPendingEmails();
  } catch (err) {
    console.error("Pending email processing failed:", err);
  }
}
