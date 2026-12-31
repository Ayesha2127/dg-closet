import { describe, expect, it } from "vitest";
import { validateOrderInput, type OrderInput } from "@/lib/orders";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function proof(type = "image/png", bytes: ArrayLike<number> = PNG): File {
  return new File([new Uint8Array(bytes)], "proof.png", { type });
}

function validInput(overrides: Partial<OrderInput> = {}): OrderInput {
  return {
    idempotencyKey: "test-idem-key",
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

describe("checkout validation", () => {
  it("accepts a complete, valid order", async () => {
    expect(await validateOrderInput(validInput())).toBeNull();
  });

  it("requires a selected delivery city", async () => {
    const problem = await validateOrderInput(validInput({ city: "" }));
    expect(problem).toBe("Please enter your city or area.");
  });

  it("rejects a city that is not one of the checkout options", async () => {
    const problem = await validateOrderInput(validInput({ city: "Atlantis" }));
    expect(problem).toBe("Please select your delivery city from the list.");
  });

  it("requires customer details", async () => {
    expect(await validateOrderInput(validInput({ fullName: "" }))).toBe(
      "Please enter your full name.",
    );
    expect(await validateOrderInput(validInput({ email: "nope" }))).toBe(
      "Please enter a valid email address.",
    );
    expect(await validateOrderInput(validInput({ phone: "abc" }))).toBe(
      "Please enter a valid phone number.",
    );
    expect(await validateOrderInput(validInput({ address: "short" }))).toBe(
      "Please enter your complete delivery address.",
    );
  });

  it("rejects an unknown payment method", async () => {
    expect(await validateOrderInput(validInput({ paymentMethod: "cod" }))).toBe(
      "Please select a payment method.",
    );
  });

  it("rejects an empty cart", async () => {
    expect(await validateOrderInput(validInput({ items: [] }))).toBe("Your cart is empty.");
  });

  it("requires a payment proof image", async () => {
    expect(await validateOrderInput(validInput({ proof: null as unknown as File }))).toBe(
      "Please upload your payment screenshot.",
    );
    expect(
      await validateOrderInput(validInput({ proof: proof("application/pdf") })),
    ).toBe("Payment proof must be a JPG, PNG, or WEBP image.");
    expect(
      await validateOrderInput(
        validInput({ proof: proof("image/png", new Uint8Array(6 * 1024 * 1024)) }),
      ),
    ).toBe("Payment proof must be 5 MB or smaller.");
  });

  it("rejects sizes the product does not offer", async () => {
    const problem = await validateOrderInput(
      validInput({
        items: [{ slug: "qurbat", size: "XXXL", color: "Dark Green", qty: 1 }],
      }),
    );
    expect(problem).toBe("Invalid size for Qurbat E Qalb.");
  });

  it("rejects colours the product does not offer", async () => {
    const problem = await validateOrderInput(
      validInput({
        items: [{ slug: "qurbat", size: "M", color: "Neon Green", qty: 1 }],
      }),
    );
    expect(problem).toBe("Invalid colour for Qurbat E Qalb.");
  });

  it("rejects quantities outside stock", async () => {
    expect(
      await validateOrderInput(
        validInput({ items: [{ slug: "qurbat", size: "M", color: "Dark Green", qty: 0 }] }),
      ),
    ).toBe("Invalid quantity for Qurbat E Qalb.");
    // Stock is 10 —50 is a legal quantity that exceeds what is available.
    expect(
      await validateOrderInput(
        validInput({ items: [{ slug: "qurbat", size: "M", color: "Dark Green", qty: 50 }] }),
      ),
    ).toBe("Not enough stock for Qurbat E Qalb (M, Dark Green).");
  });

  it("requires an idempotency key", async () => {
    expect(await validateOrderInput(validInput({ idempotencyKey: "" }))).toBe(
      "Missing request identifier.",
    );
  });

  it("rejects an unknown product", async () => {
    expect(
      await validateOrderInput(
        validInput({ items: [{ slug: "does-not-exist", size: "M", color: "x", qty: 1 }] }),
      ),
    ).toBe("Unknown product in cart: does-not-exist");
  });
});
