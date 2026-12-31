import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  recordOrderCreated: vi.fn(),
  recordPaymentDecision: vi.fn(),
  recordStatusChange: vi.fn(),
}));

vi.mock("@/lib/server/order-events", () => mocks);

import { queueAndProcessOrderEvent, processOrderEvents } from "@/lib/server/event-outbox";
import type { OrderRecord } from "@/lib/orders";

const order: OrderRecord = {
  orderNumber: "DG-20261230-1234",
  idempotencyKey: "event-outbox-test",
  createdAt: new Date().toISOString(),
  customer: {
    fullName: "Test Customer",
    email: "customer@example.com",
    phone: "+92 300 1234567",
    address: "Test address",
    city: "Karachi",
  },
  items: [],
  subtotal: 0,
  deliveryCharge: 500,
  total: 500,
  payment: { method: "bank", proofFile: "proof.png", status: "pending" },
  status: "payment_pending_verification",
  statusHistory: [{ status: "payment_pending_verification", at: new Date().toISOString() }],
  courier: { name: null, trackingNumber: null, trackingUrl: null },
  pendingEvents: [{ type: "order_created", queuedAt: new Date().toISOString() }],
};

describe("order event outbox", () => {
  beforeEach(() => {
    mocks.recordOrderCreated.mockReset();
    mocks.recordPaymentDecision.mockReset();
    mocks.recordStatusChange.mockReset();
    const dir = path.join(process.cwd(), "data");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "orders.json"), JSON.stringify([order], null, 2));
    fs.rmSync(path.join(dir, "order-event-outbox.json"), { force: true });
  });

  it("keeps the saved order and retries failed notification work", async () => {
    mocks.recordOrderCreated.mockRejectedValueOnce(new Error("notification unavailable"));
    await queueAndProcessOrderEvent(order.orderNumber, {
      type: "order_created",
      queuedAt: new Date().toISOString(),
    });

    const saved = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "data", "orders.json"), "utf8"),
    ) as OrderRecord[];
    expect(saved).toHaveLength(1);
    expect(saved[0].orderNumber).toBe(order.orderNumber);

    const outboxPath = path.join(process.cwd(), "data", "order-event-outbox.json");
    const outbox = JSON.parse(fs.readFileSync(outboxPath, "utf8")) as Array<Record<string, unknown>>;
    expect(outbox[0].state).toBe("failed");
    outbox[0].nextAttemptAt = new Date(Date.now() - 1000).toISOString();
    fs.writeFileSync(outboxPath, JSON.stringify(outbox, null, 2));

    mocks.recordOrderCreated.mockResolvedValueOnce(undefined);
    await processOrderEvents();

    const completed = JSON.parse(fs.readFileSync(outboxPath, "utf8")) as Array<Record<string, unknown>>;
    expect(completed[0].state).toBe("completed");
    const after = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "data", "orders.json"), "utf8"),
    ) as OrderRecord[];
    expect(after[0].pendingEvents).toHaveLength(0);
  });
});
