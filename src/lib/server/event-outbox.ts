import { newId, type PublicAdminUser } from "./admin";
import { readJson, updateJson } from "./store";
import { findOrder, updateOrder, type OrderRecord, type OrderStatus } from "@/lib/orders";
import {
  recordOrderCreated,
  recordPaymentDecision,
  recordStatusChange,
} from "./order-events";
import type { OrderPendingEvent } from "./event-types";

type EventOutboxRecord = OrderPendingEvent & {
  id: string;
  dedupeKey: string;
  orderNumber: string;
  state: "pending" | "processing" | "completed" | "failed" | "permanent_failed";
  attempts: number;
  nextAttemptAt: string;
  createdAt: string;
  updatedAt: string;
  lastError: string | null;
};

const EVENT_OUTBOX_FILE = "order-event-outbox.json";
const MAX_ATTEMPTS = 3;
const PROCESSING_TIMEOUT_MS = 2 * 60_000;

function eventDedupeKey(orderNumber: string, event: OrderPendingEvent): string {
  return [
    event.type,
    orderNumber,
    event.outcome ?? "",
    event.status ?? "",
    event.note ?? "",
  ].join("|");
}

async function enqueueEvent(orderNumber: string, event: OrderPendingEvent): Promise<void> {
  const now = new Date().toISOString();
  const dedupeKey = eventDedupeKey(orderNumber, event);
  await updateJson<EventOutboxRecord[]>(EVENT_OUTBOX_FILE, [], (records) => {
    const existing = records.find((record) => record.dedupeKey === dedupeKey);
    if (existing) return records;
    records.push({
      ...event,
      id: newId(),
      dedupeKey,
      orderNumber,
      state: "pending",
      attempts: 0,
      nextAttemptAt: now,
      createdAt: now,
      updatedAt: now,
      lastError: null,
    });
    return records;
  });
}

async function syncPendingOrderEvents(): Promise<void> {
  const orders = await readJson<OrderRecord[]>("orders.json", []);
  for (const order of orders) {
    for (const event of order.pendingEvents ?? []) {
      await enqueueEvent(order.orderNumber, event);
    }
  }
}

async function removePendingEvent(orderNumber: string, event: OrderPendingEvent): Promise<void> {
  const key = eventDedupeKey(orderNumber, event);
  await updateOrder(orderNumber, (order) => {
    order.pendingEvents = (order.pendingEvents ?? []).filter(
      (item) => eventDedupeKey(orderNumber, item) !== key,
    );
  });
}

async function processRecord(record: EventOutboxRecord): Promise<void> {
  const order = await findOrder(record.orderNumber);
  if (!order) {
    throw new Error("Order not found for queued event.");
  }

  if (record.type === "order_created") {
    await recordOrderCreated(order);
  } else if (record.type === "payment_decision") {
    const actor: PublicAdminUser = record.actor ?? {
      id: "system",
      name: "DG Closet",
      email: "system@dgcloset.local",
      role: "owner",
      permissions: [],
      active: false,
      channels: { dashboard: false, email: false, push: false },
    };
    await recordPaymentDecision(order, actor, record.outcome ?? "verified", record.note);
  } else if (record.type === "status_change" && record.status) {
    const actor: PublicAdminUser = record.actor ?? {
      id: "system",
      name: "DG Closet",
      email: "system@dgcloset.local",
      role: "owner",
      permissions: [],
      active: false,
      channels: { dashboard: false, email: false, push: false },
    };
    await recordStatusChange(order, actor, record.status as OrderStatus, record.note);
  }
}

export async function processOrderEvents(limit = 10): Promise<void> {
  await syncPendingOrderEvents();
  const now = Date.now();
  let claimed: EventOutboxRecord[] = [];
  await updateJson<EventOutboxRecord[]>(EVENT_OUTBOX_FILE, [], (records) => {
    claimed = [];
    for (const record of records) {
      if (claimed.length >= limit) break;
      const due =
        (record.state === "pending" ||
          (record.state === "failed" &&
            record.attempts < MAX_ATTEMPTS &&
            new Date(record.nextAttemptAt).getTime() <= now) ||
          (record.state === "processing" &&
            now - new Date(record.updatedAt).getTime() >= PROCESSING_TIMEOUT_MS));
      if (!due) continue;
      record.state = "processing";
      record.attempts += 1;
      record.updatedAt = new Date().toISOString();
      claimed.push(record);
    }
    return records;
  });

  for (const record of claimed) {
    try {
      await processRecord(record);
      await updateJson<EventOutboxRecord[]>(EVENT_OUTBOX_FILE, [], (records) =>
        records.map((item) =>
          item.id === record.id
            ? {
                ...item,
                state: "completed" as const,
                updatedAt: new Date().toISOString(),
                lastError: null,
              }
            : item,
        ),
      );
      await removePendingEvent(record.orderNumber, record);
    } catch (err) {
      const permanent = record.attempts >= MAX_ATTEMPTS;
      await updateJson<EventOutboxRecord[]>(EVENT_OUTBOX_FILE, [], (records) =>
        records.map((item) =>
          item.id === record.id
            ? {
                ...item,
                state: permanent ? ("permanent_failed" as const) : ("failed" as const),
                updatedAt: new Date().toISOString(),
                nextAttemptAt: new Date(
                  Date.now() + Math.min(60 * 60_000, 60_000 * 2 ** (record.attempts - 1)),
                ).toISOString(),
                lastError: err instanceof Error ? err.message : "event failed",
              }
            : item,
        ),
      );
      console.error("Order event processing failed:", err);
    }
  }
}

export async function queueAndProcessOrderEvent(
  orderNumber: string,
  event: OrderPendingEvent,
): Promise<void> {
  await enqueueEvent(orderNumber, event);
  try {
    await processOrderEvents();
  } catch (err) {
    console.error("Queued order event will be retried later:", err);
  }
}
