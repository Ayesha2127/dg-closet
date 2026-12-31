import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { findOrder, lookupOrder, type OrderRecord } from "@/lib/orders";
import { POST } from "@/app/api/orders/lookup/route";

const FIXTURE: OrderRecord = {
  orderNumber: "DG-20261219-1111",
  idempotencyKey: "fixture-idem",
  createdAt: "2026-12-19T10:00:00.000Z",
  customer: {
    fullName: "Fixture Customer",
    email: "fixture@example.com",
    phone: "+92 300 1234567",
    address: "House 1, Street 2, DHA Phase 6",
    city: "Karachi",
    instructions: "Leave at the gate",
  },
  items: [
    { slug: "qurbat", name: "Qurbat E Qalb", size: "M", color: "Dark Green", qty: 1, unitPrice: 19500 },
  ],
  subtotal: 19500,
  deliveryCharge: 500,
  total: 20000,
  payment: { method: "bank", proofFile: "proof.png", status: "pending" },
  status: "payment_pending_verification",
  statusHistory: [
    { status: "payment_pending_verification", at: "2026-12-19T10:00:00.000Z", note: "Order placed online." },
  ],
  courier: { name: null, trackingNumber: null, trackingUrl: null },
};

async function lookupRequest(body: unknown): Promise<Response> {
  return POST(
    new Request("http://localhost/api/orders/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

beforeAll(() => {
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "orders.json"), JSON.stringify([FIXTURE], null, 2));
});

describe("order lookup — data layer", () => {
  it("returns the order for the matching number and email", async () => {
    const order = await lookupOrder("DG-20261219-1111", "fixture@example.com");
    expect(order?.orderNumber).toBe(FIXTURE.orderNumber);
    expect(order?.total).toBe(20000);
    expect(order?.deliveryCharge).toBe(500);
  });

  it("is case-insensitive on the order number and email", async () => {
    expect(await lookupOrder("dg-20261219-1111", "FIXTURE@EXAMPLE.COM")).not.toBeNull();
  });

  it("returns null when the email does not match", async () => {
    expect(await lookupOrder("DG-20261219-1111", "someone-else@example.com")).toBeNull();
  });

  it("returns null for an unknown order number", async () => {
    expect(await lookupOrder("DG-20261219-9999", "fixture@example.com")).toBeNull();
  });

  it("never returns an order by number alone", async () => {
    const leaked = await findOrder("DG-20261219-1111");
    // findOrder is the admin-side helper — the public lookup must not use it.
    expect(leaked?.customer.email).toBe("fixture@example.com");
    expect(await lookupOrder("DG-20261219-1111", "")).toBeNull();
  });
});

describe("order lookup — API route", () => {
  it("rejects a malformed order number", async () => {
    const res = await lookupRequest({ orderNumber: "1234", email: "a@b.com" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/valid order number/);
  });

  it("rejects a malformed email", async () => {
    const res = await lookupRequest({ orderNumber: "DG-20261219-1111", email: "not-an-email" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/valid email/);
  });

  it("answers 404 with an identical message for wrong email and unknown order", async () => {
    const wrongEmail = await lookupRequest({
      orderNumber: "DG-20261219-1111",
      email: "intruder@example.com",
    });
    const unknownOrder = await lookupRequest({
      orderNumber: "DG-20261219-9999",
      email: "fixture@example.com",
    });
    expect(wrongEmail.status).toBe(404);
    expect(unknownOrder.status).toBe(404);
    const a = (await wrongEmail.json()).error;
    const b = (await unknownOrder.json()).error;
    expect(a).toBe(b);
  });

  it("returns the order for valid credentials", async () => {
    const res = await lookupRequest({
      orderNumber: "DG-20261219-1111",
      email: "fixture@example.com",
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.order.orderNumber).toBe("DG-20261219-1111");
    expect(json.order.total).toBe(20000);
    expect(json.order.deliveryCharge).toBe(500);
    expect(json.order.city).toBe("Karachi");
  });

  it("never leaks private customer fields in the response", async () => {
    const res = await lookupRequest({
      orderNumber: "DG-20261219-1111",
      email: "fixture@example.com",
    });
    const json = await res.json();
    const payload = JSON.stringify(json.order);
    expect(payload).not.toContain("Fixture Customer");
    expect(payload).not.toContain("fixture@example.com");
    expect(payload).not.toContain("300 1234567");
    expect(payload).not.toContain("DHA Phase 6");
    expect(payload).not.toContain("Leave at the gate");
    expect(json.order).not.toHaveProperty("email");
    expect(json.order).not.toHaveProperty("customer");
    expect(json.order).not.toHaveProperty("idempotencyKey");
  });

  it("rejects a non-JSON body", async () => {
    const res = await POST(
      new Request("http://localhost/api/orders/lookup", { method: "POST", body: "not-json" }),
    );
    expect(res.status).toBe(400);
  });
});
