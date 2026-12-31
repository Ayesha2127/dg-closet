import crypto from "crypto";
import type { OrderInput, OrderRecord } from "@/lib/orders";

export class IdempotencyConflictError extends Error {
  constructor() {
    super("This request identifier has already been used. Please refresh and try again.");
    this.name = "IdempotencyConflictError";
  }
}

function clean(value: string | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

export function createOrderRequestFingerprint(input: OrderInput): string {
  const canonical = {
    fullName: clean(input.fullName),
    email: clean(input.email).toLowerCase(),
    phone: clean(input.phone),
    address: clean(input.address),
    city: clean(input.city).toLowerCase(),
    instructions: clean(input.instructions),
    paymentMethod: clean(input.paymentMethod),
    items: input.items
      .map((item) => ({
        slug: clean(item.slug),
        size: clean(item.size),
        color: clean(item.color),
        qty: item.qty,
        customRequest: clean(item.customRequest),
      }))
      .sort((a, b) =>
        `${a.slug}|${a.size}|${a.color}|${a.customRequest}`.localeCompare(
          `${b.slug}|${b.size}|${b.color}|${b.customRequest}`,
        ),
      ),
  };
  return crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

export function isMatchingIdempotentReplay(
  order: OrderRecord,
  input: OrderInput,
): boolean {
  if (clean(order.customer.email).toLowerCase() !== clean(input.email).toLowerCase()) {
    return false;
  }
  if (!order.idempotencyFingerprint) return true;
  return order.idempotencyFingerprint === createOrderRequestFingerprint(input);
}
