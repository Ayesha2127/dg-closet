import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  createOrder,
  findOrder,
  readOrders,
  safeProofPath,
  validateOrderInput,
  type OrderInput,
  type OrderRecord,
} from "@/lib/orders";
import { getCatalog } from "@/lib/catalog";
import {
  createOrderRequestFingerprint,
  IdempotencyConflictError,
} from "@/lib/server/idempotency";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

let n = 0;
function idem(): string {
  n += 1;
  return `order-creation-${n}`;
}

function proof(type = "image/png", bytes: ArrayLike<number> = PNG): File {
  return new File([new Uint8Array(bytes)], "proof.png", { type });
}

function validInput(overrides: Partial<OrderInput> = {}): OrderInput {
  return {
    idempotencyKey: idem(),
    fullName: "Test Customer",
    email: "customer@example.com",
    phone: "+92 300 1234567",
    address: "House 123, Street 45, DHA Phase 6",
    city: "Karachi",
    paymentMethod: "bank",
    items: [{ slug: "qurbat", size: "M", color: "Dark Green", qty: 1 }],
    proof: proof(),
    ...overrides,
  };
}

describe("order creation — successful flow", () => {
  it("creates a pending-verification order with a real order number", async () => {
    const { order, duplicate } = await createOrder(validInput());
    expect(duplicate).toBe(false);
    expect(order.orderNumber).toMatch(/^DG-\d{8}-\d{4,6}$/);
    expect(order.status).toBe("payment_pending_verification");
    expect(order.payment.status).toBe("pending");
    expect(order.customer.email).toBe("customer@example.com");
  });

  it("calculates prices from the catalogue, never from the client", async () => {
    const product = await getCatalog().getProduct("qurbat");
    if (!product) throw new Error("seed product missing");
    // A smuggled client-side price must be ignored.
    const input = validInput({
      items: [
        { slug: "qurbat", size: "M", color: "Dark Green", qty: 2, price: 1 } as never,
      ],
    });
    const { order } = await createOrder(input);
    const item = order.items[0];
    if (!item) throw new Error("order has no items");
    expect(item.unitPrice).toBe(product.price ?? 0);
    expect(order.subtotal).toBe((product.price ?? 0) * 2);
  });

  it("calculates delivery from the saved city (Karachi 500 / other 700)", async () => {
    const karachi = await createOrder(validInput({ city: "Karachi" }));
    const lahore = await createOrder(validInput({ city: "Lahore" }));
    expect(karachi.order.deliveryCharge).toBe(500);
    expect(karachi.order.total).toBe(karachi.order.subtotal + 500);
    expect(lahore.order.deliveryCharge).toBe(700);
    expect(lahore.order.total).toBe(lahore.order.subtotal + 700);
  });

  it("stores the payment proof privately on disk", async () => {
    const { order } = await createOrder(validInput());
    const proofPath = path.join(
      process.cwd(),
      "data",
      "payment-proofs",
      order.payment.proofFile,
    );
    expect(fs.existsSync(proofPath)).toBe(true);
    // Never inside the public web root.
    expect(order.payment.proofFile.startsWith("/")).toBe(false);
    expect(fs.existsSync(path.join(process.cwd(), "public", order.payment.proofFile))).toBe(false);
  });
});

describe("order creation — idempotency and duplicates", () => {
  it("prevents duplicate submissions with the same idempotency key", async () => {
    const key = idem();
    const first = await createOrder(validInput({ idempotencyKey: key }));
    const second = await createOrder(validInput({ idempotencyKey: key }));
    expect(second.duplicate).toBe(true);
    expect(second.order.orderNumber).toBe(first.order.orderNumber);
    const stored = (await readOrders()).filter((o) => o.idempotencyKey === key);
    expect(stored).toHaveLength(1);
  });

  it("idempotent replay returns the correct existing order unchanged", async () => {
    const key = idem();
    const first = await createOrder(validInput({ idempotencyKey: key }));
    const before = (await readOrders()).length;
    const replay = await createOrder(validInput({ idempotencyKey: key }));
    expect(replay.order).toEqual(first.order);
    expect((await readOrders()).length).toBe(before);
    expect((await findOrder(first.order.orderNumber))?.idempotencyKey).toBe(key);
  });

  it("creates separate orders for separate submissions", async () => {
    const a = await createOrder(validInput());
    const b = await createOrder(validInput());
    expect(b.order.orderNumber).not.toBe(a.order.orderNumber);
  });

  it("rejects a missing idempotency key before anything is written", async () => {
    const problem = await validateOrderInput(validInput({ idempotencyKey: "" }));
    expect(problem).toBe("Missing request identifier.");
    const problem2 = await validateOrderInput(
      validInput({ idempotencyKey: "x".repeat(101) }),
    );
    expect(problem2).toBe("Missing request identifier.");
  });

  it("binds the idempotency key to customer identity and request payload", async () => {
    const key = idem();
    await createOrder(validInput({ idempotencyKey: key }));
    await expect(
      createOrder(validInput({ idempotencyKey: key, email: "other@example.com" })),
    ).rejects.toBeInstanceOf(IdempotencyConflictError);
    await expect(
      createOrder(
        validInput({ idempotencyKey: key, address: "A different address in Lahore" }),
      ),
    ).rejects.toBeInstanceOf(IdempotencyConflictError);
    expect((await readOrders()).filter((o) => o.idempotencyKey === key)).toHaveLength(1);
  });

  it("keeps the request fingerprint stable across reordered cart lines", () => {
    const first = validInput({
      items: [
        { slug: "qurbat", size: "M", color: "Dark Green", qty: 1 },
        { slug: "jhilk", size: "L", color: "Red", qty: 2 },
      ],
    });
    const second = validInput({
      ...first,
      items: [...first.items].reverse(),
    });
    expect(createOrderRequestFingerprint(first)).toBe(createOrderRequestFingerprint(second));
    expect(createOrderRequestFingerprint(first)).not.toBe(
      createOrderRequestFingerprint({ ...first, email: "other@example.com" }),
    );
  });

  it("creates one order for concurrent identical submissions", async () => {
    const key = idem();
    const input = validInput({ idempotencyKey: key });
    const results = await Promise.all([createOrder(input), createOrder(input)]);
    expect(results.filter((r) => !r.duplicate)).toHaveLength(1);
    expect(results.filter((r) => r.duplicate)).toHaveLength(1);
    expect((await readOrders()).filter((o) => o.idempotencyKey === key)).toHaveLength(1);
  });

  it("supports legacy replay only when the customer email matches", async () => {
    const key = idem();
    const first = await createOrder(validInput({ idempotencyKey: key }));
    const legacy = { ...first.order, idempotencyFingerprint: undefined } as OrderRecord;
    fs.writeFileSync(
      path.join(process.cwd(), "data", "orders.json"),
      JSON.stringify([legacy], null, 2),
    );
    const replay = await createOrder(validInput({ idempotencyKey: key }));
    expect(replay.duplicate).toBe(true);
    await expect(
      createOrder(validInput({ idempotencyKey: key, email: "other@example.com" })),
    ).rejects.toBeInstanceOf(IdempotencyConflictError);
  });
});

describe("order creation — invalid orders are rejected", () => {
  it("rejects an unknown product (validation and creation)", async () => {
    const problem = await validateOrderInput(
      validInput({ items: [{ slug: "ghost", size: "M", color: "x", qty: 1 }] }),
    );
    expect(problem).toBe("Unknown product in cart: ghost");
    await expect(
      createOrder(validInput({ items: [{ slug: "ghost", size: "M", color: "x", qty: 1 }] })),
    ).rejects.toThrow("Unknown product in cart: ghost");
  });

  it("rejects sizes and colours the product does not offer", async () => {
    expect(
      await validateOrderInput(
        validInput({ items: [{ slug: "qurbat", size: "XXL", color: "Dark Green", qty: 1 }] }),
      ),
    ).toBe("Invalid size for Qurbat E Qalb.");
    expect(
      await validateOrderInput(
        validInput({ items: [{ slug: "qurbat", size: "M", color: "Neon", qty: 1 }] }),
      ),
    ).toBe("Invalid colour for Qurbat E Qalb.");
  });

  it("rejects quantities beyond available stock", async () => {
    const problem = await validateOrderInput(
      validInput({ items: [{ slug: "qurbat", size: "M", color: "Dark Green", qty: 50 }] }),
    );
    expect(problem).toBe("Not enough stock for Qurbat E Qalb (M, Dark Green).");
  });

  it("rejects TBA and nonpositive prices at checkout", async () => {
    const catalog = getCatalog();
    const product = await catalog.getProduct("qurbat");
    if (!product) throw new Error("seed product missing");
    const original = product.price;
    try {
      await catalog.updateProduct("qurbat", { ...product, price: null });
      expect(await validateOrderInput(validInput())).toBe(
        "Qurbat E Qalb is not available for purchase yet.",
      );
      await expect(createOrder(validInput())).rejects.toThrow(
        "Qurbat E Qalb is not available for purchase yet.",
      );
      await catalog.updateProduct("qurbat", { ...product, price: 0 });
      expect(await validateOrderInput(validInput())).toBe(
        "Qurbat E Qalb is not available for purchase yet.",
      );
    } finally {
      await catalog.updateProduct("qurbat", { ...product, price: original });
    }
  });
});

describe("order creation — payment-proof security", () => {
  it("rejects a spoofed image type when the bytes are not that format", async () => {
    const problem = await validateOrderInput(
      validInput({ proof: proof("image/png", JPEG) }),
    );
    expect(problem).toBe("Payment proof must be a JPG, PNG, or WEBP image.");
  });

  it("accepts a real image of the declared type", async () => {
    expect(await validateOrderInput(validInput({ proof: proof("image/png", PNG) }))).toBeNull();
    expect(
      await validateOrderInput(validInput({ proof: proof("image/jpeg", JPEG) })),
    ).toBeNull();
  });

  it("sanitises stored proof names and blocks path traversal", async () => {
    const { order } = await createOrder(validInput());
    expect(safeProofPath(order.payment.proofFile)).toContain(
      `${path.sep}data${path.sep}payment-proofs${path.sep}`,
    );
    expect(safeProofPath("../../../.env.local")).toBeNull();
    expect(safeProofPath("..")).toBeNull();
    expect(safeProofPath("a/b.png")).toBeNull();
    expect(safeProofPath("a\\b.png")).toBeNull();
    expect(safeProofPath("")).toBeNull();
    expect(safeProofPath("x".repeat(200))).toBeNull();
    expect(safeProofPath("proof with spaces.png")).toBeNull();
  });
});

describe("order creation — server-side input limits", () => {
  it("caps customer field lengths", async () => {
    expect(await validateOrderInput(validInput({ fullName: "x".repeat(101) }))).toBe(
      "Please enter your full name.",
    );
    expect(
      await validateOrderInput(validInput({ email: `${"x".repeat(250)}@e.co` })),
    ).toBe("Please enter a valid email address.");
    expect(
      await validateOrderInput(validInput({ address: "x".repeat(501) })),
    ).toBe("Please enter your complete delivery address.");
    expect(
      await validateOrderInput(validInput({ instructions: "x".repeat(1001) })),
    ).toBe("Delivery instructions are too long.");
  });

  it("caps the number of cart lines", async () => {
    const items = Array.from({ length: 21 }, () => ({
      slug: "qurbat",
      size: "M",
      color: "Dark Green",
      qty: 1,
    }));
    const problem = await validateOrderInput(validInput({ items }));
    expect(problem).toBe("Your cart has too many items.");
  });
});
