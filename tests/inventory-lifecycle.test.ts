import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { createOrder, type OrderInput } from "@/lib/orders";
import { getCatalog } from "@/lib/catalog";
import type { PublicAdminUser } from "@/lib/permissions";
import { ALL_PERMISSIONS } from "@/lib/permissions";
import { applyPaymentDecision } from "@/lib/server/payment";
import { cancelOrderWithStockRestoration } from "@/lib/server/order-inventory";

const actor: PublicAdminUser = {
  id: "owner-1",
  name: "Owner",
  email: "owner@example.com",
  role: "owner",
  permissions: [...ALL_PERMISSIONS],
  active: true,
  channels: { dashboard: true, email: true, push: false },
};

let idem = 0;
function orderInput(slug: string, size: string, color: string, qty = 1): OrderInput {
  idem += 1;
  return {
    idempotencyKey: `inventory-${idem}`,
    fullName: "Test Customer",
    email: "customer@example.com",
    phone: "+92 300 1234567",
    address: "Test address, Karachi",
    city: "Karachi",
    paymentMethod: "bank",
    items: [{ slug, size, color, qty }],
    proof: new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], "proof.png", {
      type: "image/png",
    }),
  };
}

async function createVariantProduct(stock = 2) {
  const catalog = getCatalog();
  return catalog.createProduct({
    name: "Variant Piece",
    slug: "variant-piece",
    collectionSlug: "qurbat",
    price: 1000,
    description: "Variant test product",
    sizes: ["M"],
    colors: ["Black"],
    stock,
    featured: false,
    published: true,
    images: [],
    video: null,
    care: null,
    fabric: null,
    inventoryMode: "variant",
    variants: [{ size: "M", color: "Black", stock }],
  });
}

async function readOrder(orderNumber: string) {
  const orders = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "data", "orders.json"), "utf8"),
  ) as Array<{ orderNumber: string; [key: string]: unknown }>;
  return orders.find((o) => o.orderNumber === orderNumber);
}

describe("stock and payment lifecycle", () => {
  beforeEach(() => {
    fs.rmSync(path.join(process.cwd(), "data", "orders.json"), { force: true });
    fs.rmSync(path.join(process.cwd(), "data", "catalog.json"), { force: true });
    fs.rmSync(path.join(process.cwd(), "data", "inventory.json"), { force: true });
    fs.rmSync(path.join(process.cwd(), "data", "payment-proofs"), {
      recursive: true,
      force: true,
    });
    fs.mkdirSync(path.join(process.cwd(), "data", "payment-proofs"), { recursive: true });
  });

  it("keeps legacy stock unchanged when an order is created and records the variant ID", async () => {
    const before = (await getCatalog().getProduct("qurbat"))?.stock;
    const { order } = await createOrder(orderInput("qurbat", "M", "Dark Green"));
    const after = (await getCatalog().getProduct("qurbat"))?.stock;
    expect(after).toBe(before);
    expect(order.items[0].variantId).toMatch(/^dgv-/);
    expect(order.stockLedger).toBeUndefined();
  });

  it("keeps exact variant stock unchanged while payment is pending", async () => {
    await createVariantProduct(2);
    const { order } = await createOrder(orderInput("variant-piece", "M", "Black"));
    const product = await getCatalog().getProduct("variant-piece");
    expect(product?.variants?.[0].stock).toBe(2);
    expect(order.status).toBe("payment_pending_verification");
  });

  it("deducts exact variant stock once on successful verification and never twice", async () => {
    await createVariantProduct(2);
    const { order } = await createOrder(orderInput("variant-piece", "M", "Black"));
    const first = await applyPaymentDecision({
      orderNumber: order.orderNumber,
      outcome: "verified",
      actor,
    });
    expect(first.changed).toBe(true);
    expect((await getCatalog().getProduct("variant-piece"))?.variants?.[0].stock).toBe(1);
    expect(first.order.stockLedger?.filter((e) => e.type === "deduction")).toHaveLength(1);

    const second = await applyPaymentDecision({
      orderNumber: order.orderNumber,
      outcome: "verified",
      actor,
    });
    expect(second.changed).toBe(false);
    expect((await getCatalog().getProduct("variant-piece"))?.variants?.[0].stock).toBe(1);
    expect(second.order.stockLedger?.filter((e) => e.type === "deduction")).toHaveLength(1);
  });

  it("fails safely without deduction or verification when stock is insufficient", async () => {
    await createVariantProduct(1);
    const { order } = await createOrder(orderInput("variant-piece", "M", "Black"));
    await getCatalog().updateProduct("variant-piece", {
      inventoryMode: "variant",
      variants: [{ size: "M", color: "Black", stock: 0 }],
    });

    await expect(
      applyPaymentDecision({
        orderNumber: order.orderNumber,
        outcome: "verified",
        actor,
      }),
    ).rejects.toMatchObject({ code: "insufficient_stock", status: 409 });

    const stored = await readOrder(order.orderNumber);
    expect(stored?.status).toBe("payment_pending_verification");
    expect(stored?.payment).toMatchObject({ status: "pending" });
    expect((await getCatalog().getProduct("variant-piece"))?.variants?.[0].stock).toBe(0);
    expect(stored?.stockLedger).toBeUndefined();
  });

  it("deducts only at successful rejected-to-verified recovery", async () => {
    await createVariantProduct(2);
    const { order } = await createOrder(orderInput("variant-piece", "M", "Black"));
    await applyPaymentDecision({ orderNumber: order.orderNumber, outcome: "rejected", actor });
    expect((await getCatalog().getProduct("variant-piece"))?.variants?.[0].stock).toBe(2);

    await applyPaymentDecision({ orderNumber: order.orderNumber, outcome: "verified", actor });
    expect((await getCatalog().getProduct("variant-piece"))?.variants?.[0].stock).toBe(1);
  });

  it("restores stock exactly once when a verified order is cancelled", async () => {
    await createVariantProduct(2);
    const { order } = await createOrder(orderInput("variant-piece", "M", "Black"));
    await applyPaymentDecision({ orderNumber: order.orderNumber, outcome: "verified", actor });
    expect((await getCatalog().getProduct("variant-piece"))?.variants?.[0].stock).toBe(1);

    const first = await cancelOrderWithStockRestoration({
      orderNumber: order.orderNumber,
      actor,
    });
    expect(first.restocked).toBe(true);
    expect((await getCatalog().getProduct("variant-piece"))?.variants?.[0].stock).toBe(2);
    expect(first.order.stockLedger?.filter((e) => e.type === "restoration")).toHaveLength(1);

    const second = await cancelOrderWithStockRestoration({
      orderNumber: order.orderNumber,
      actor,
    });
    expect(second.changed).toBe(false);
    expect((await getCatalog().getProduct("variant-piece"))?.variants?.[0].stock).toBe(2);
    expect(second.order.stockLedger?.filter((e) => e.type === "restoration")).toHaveLength(1);
  });

  it("does not restore stock when a pending order is cancelled", async () => {
    await createVariantProduct(2);
    const { order } = await createOrder(orderInput("variant-piece", "M", "Black"));
    const result = await cancelOrderWithStockRestoration({
      orderNumber: order.orderNumber,
      actor,
    });
    expect(result.restocked).toBe(false);
    expect((await getCatalog().getProduct("variant-piece"))?.variants?.[0].stock).toBe(2);
    expect(result.order.stockLedger).toBeUndefined();
  });

  it("handles concurrent payment verification with one deduction", async () => {
    await createVariantProduct(2);
    const { order } = await createOrder(orderInput("variant-piece", "M", "Black"));
    const results = await Promise.all([
      applyPaymentDecision({ orderNumber: order.orderNumber, outcome: "verified", actor }),
      applyPaymentDecision({ orderNumber: order.orderNumber, outcome: "verified", actor }),
    ]);
    expect(results.filter((r) => r.changed)).toHaveLength(1);
    expect((await getCatalog().getProduct("variant-piece"))?.variants?.[0].stock).toBe(1);
    expect(results[0].order.stockLedger?.filter((e) => e.type === "deduction")).toHaveLength(1);
  });

  it("uses legacy-safe product-level deduction until variant stock is activated", async () => {
    const { order } = await createOrder(orderInput("qurbat", "M", "Dark Green", 2));
    await applyPaymentDecision({ orderNumber: order.orderNumber, outcome: "verified", actor });
    expect((await getCatalog().getProduct("qurbat"))?.stock).toBe(8);
  });

  it("rejects duplicate lines whose combined quantity exceeds variant stock", async () => {
    await createVariantProduct(2);
    const input = orderInput("variant-piece", "M", "Black");
    input.items = [
      { slug: "variant-piece", size: "M", color: "Black", qty: 2 },
      { slug: "variant-piece", size: "M", color: "Black", qty: 1 },
    ];
    await expect(createOrder(input)).rejects.toThrow(
      "Not enough stock for Variant Piece (M, Black).",
    );
  });
});
