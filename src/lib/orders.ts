import path from "path";
import crypto from "crypto";
import { getCatalog } from "@/lib/catalog";
import { toPublicConfig } from "@/config/store";
import { chargeForCity, isValidCityOption } from "@/config/delivery";
import { readStoreConfig } from "@/lib/server/store-config";
import { readJson, updateJson, updateJsonDocuments } from "@/lib/server/store";
import { rateLimit } from "@/lib/server/rate-limit";
import { sniffImageType, sniffImageUpload } from "@/lib/server/file-signature";
import { savePrivatePaymentProof } from "@/lib/server/proof-storage";
import {
  createOrderRequestFingerprint,
  IdempotencyConflictError,
  isMatchingIdempotentReplay,
} from "@/lib/server/idempotency";
import {
  availableVariantStock,
  variantIdFor,
} from "@/lib/catalog/variants";
import type { Product, Collection } from "@/lib/catalog/types";
import type { OrderStockEntry } from "@/lib/server/inventory";
import type { OrderPendingEvent } from "@/lib/server/event-types";

/**
 * Order persistence — orders go through the storage layer (Postgres when
 * DATABASE_URL is set, otherwise ./data/orders.json). New payment proofs use
 * private Supabase Storage when configured, with local private storage as a
 * development/legacy fallback. Proofs are never stored in the public directory.
 */

export type OrderStatus =
  | "payment_pending_verification"
  | "payment_rejected"
  | "payment_verified"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "cancelled";

export type OrderItem = {
  slug: string;
  name: string;
  size: string;
  color: string;
  variantId?: string;
  qty: number;
  unitPrice: number;
  /** Customer's customised colour request for this line, if any. */
  customRequest?: string;
};

export type StatusEvent = {
  status: OrderStatus;
  at: string;
  /** System-generated, customer-safe text only. Admin commentary lives in internalNotes. */
  note?: string;
};

export type InternalNote = {
  at: string;
  by: string;
  text: string;
};

export type OrderRecord = {
  orderNumber: string;
  idempotencyKey: string;
  idempotencyFingerprint?: string;
  createdAt: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    instructions?: string;
  };
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number | null;
  total: number;
  payment: {
    method: string;
    proofFile: string;
    proofStorage?: "supabase" | "local";
    status: "pending" | "verified" | "rejected";
  };
  status: OrderStatus;
  statusHistory: StatusEvent[];
  /** Internal admin notes — never returned to customers. */
  internalNotes?: InternalNote[];
  courier: { name: string | null; trackingNumber: string | null; trackingUrl: string | null };
  stockLedger?: OrderStockEntry[];
  pendingEvents?: OrderPendingEvent[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const ORDERS_KEY = "orders.json";
const PROOFS_DIR = path.join(DATA_DIR, "payment-proofs");

export const MAX_PROOF_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PROOF_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

/**
 * Resolve a payment-proof filename to its absolute path, refusing anything
 * that could escape the private proofs directory (path traversal defence).
 * Returns null for unsafe names.
 */
export function safeProofPath(fileName: string): string | null {
  if (!fileName || fileName.length > 120) return null;
  if (!/^[A-Za-z0-9._-]+$/.test(fileName)) return null;
  const resolved = path.resolve(PROOFS_DIR, fileName);
  if (!resolved.startsWith(PROOFS_DIR + path.sep)) return null;
  return resolved;
}

export type OrderInput = {
  idempotencyKey: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  instructions?: string;
  paymentMethod: string;
  items: {
    slug: string;
    size: string;
    color: string;
    variantId?: string;
    qty: number;
    customRequest?: string;
  }[];
  proof: File;
};

export async function readOrders(): Promise<OrderRecord[]> {
  const orders = await readJson<OrderRecord[]>(ORDERS_KEY, []);
  return Array.isArray(orders) ? orders : [];
}

export async function findOrderByIdempotency(input: OrderInput): Promise<OrderRecord | null> {
  const orders = await readOrders();
  const existing = orders.find((o) => o.idempotencyKey === input.idempotencyKey);
  if (!existing) return null;
  if (!isMatchingIdempotentReplay(existing, input)) {
    throw new IdempotencyConflictError();
  }
  return existing;
}

async function uniqueOrderNumber(orders: OrderRecord[]): Promise<string> {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  for (let i = 0; i < 20; i++) {
    const suffix = crypto.randomInt(100000, 1000000);
    const candidate = `DG-${stamp}-${suffix}`;
    if (!orders.some((o) => o.orderNumber === candidate)) return candidate;
  }
  throw new Error("Could not allocate a unique order number.");
}

export async function validateOrderInput(input: OrderInput): Promise<string | null> {
  if (!input.idempotencyKey || input.idempotencyKey.length > 100)
    return "Missing request identifier.";
  const fullName = input.fullName?.trim() ?? "";
  if (!fullName || fullName.length < 2 || fullName.length > 100)
    return "Please enter your full name.";
  const email = input.email?.trim() ?? "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Please enter a valid email address.";
  if (!/^[+\d][\d\s-]{6,19}$/.test(input.phone.trim()))
    return "Please enter a valid phone number.";
  const address = input.address?.trim() ?? "";
  if (!address || address.length < 10 || address.length > 500)
    return "Please enter your complete delivery address.";
  if (!input.city || input.city.trim().length < 2)
    return "Please enter your city or area.";
  if (!isValidCityOption(input.city))
    return "Please select your delivery city from the list.";
  if ((input.instructions?.length ?? 0) > 1000)
    return "Delivery instructions are too long.";

  const cfg = toPublicConfig(await readStoreConfig());
  if (!cfg.paymentMethods.some((m) => m.id === input.paymentMethod))
    return "Please select a payment method.";
  if (!input.items || input.items.length === 0)
    return "Your cart is empty.";
  if (input.items.length > 20)
    return "Your cart has too many items.";
  if (!input.proof) return "Please upload your payment screenshot.";

  const ext = ALLOWED_PROOF_TYPES[input.proof.type];
  if (!ext) return "Payment proof must be a JPG, PNG, or WEBP image.";
  if (input.proof.size > MAX_PROOF_BYTES)
    return "Payment proof must be 5 MB or smaller.";
  // Never trust the client-declared type: the bytes must really be that image.
  const sniffed = await sniffImageUpload(input.proof);
  if (sniffed !== input.proof.type)
    return "Payment proof must be a JPG, PNG, or WEBP image.";

  const catalog = getCatalog();
  const requestedStock = new Map<string, number>();
  for (const item of input.items) {
    const product = await catalog.getProduct(item.slug);
    if (!product) return `Unknown product in cart: ${item.slug}`;
    if (product.price === null || product.price === undefined || !Number.isFinite(product.price) || product.price <= 0) {
      return `${product.name} is not available for purchase yet.`;
    }
    if (!product.sizes.includes(item.size))
      return `Invalid size for ${product.name}.`;
    if (product.colors.length > 0 && !product.colors.includes(item.color))
      return `Invalid colour for ${product.name}.`;
    if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > 99)
      return `Invalid quantity for ${product.name}.`;
    if (
      item.customRequest !== undefined &&
      (typeof item.customRequest !== "string" || item.customRequest.length > 300)
    )
      return `Custom colour request is too long for ${product.name}.`;

    const stockKey = `${product.slug}\u0000${item.size}\u0000${item.color}`;
    requestedStock.set(stockKey, (requestedStock.get(stockKey) ?? 0) + item.qty);
  }

  for (const item of input.items) {
    const product = await catalog.getProduct(item.slug);
    if (!product) return `Unknown product in cart: ${item.slug}`;
    const stockKey = `${product.slug}\u0000${item.size}\u0000${item.color}`;
    const requested = requestedStock.get(stockKey) ?? item.qty;
    const available = availableVariantStock(product, item.size, item.color);
    if (requested > available) {
      return `Not enough stock for ${product.name} (${item.size}, ${item.color}).`;
    }
  }
  return null;
}

export async function createOrder(input: OrderInput): Promise<{
  order: OrderRecord;
  duplicate: boolean;
}> {
  const replay = await findOrderByIdempotency(input);
  if (replay) return { order: replay, duplicate: true };

  const problem = await validateOrderInput(input);
  if (problem) throw new Error(problem);

  const cfg = await readStoreConfig();
  await getCatalog().listProducts({ includeUnpublished: true });
  let result: { order: OrderRecord; duplicate: boolean } | null = null;
  await updateJsonDocuments<{
    orders: OrderRecord[];
    catalog: { products: Product[]; collections: Collection[] };
  }>(
    [ORDERS_KEY, "catalog.json"],
    { orders: [], catalog: { products: [], collections: [] } },
    async (documents) => {
      const orders = Array.isArray(documents.orders) ? documents.orders : [];
      const products = Array.isArray(documents.catalog?.products)
        ? documents.catalog.products
        : [];
      const existing = orders.find((o) => o.idempotencyKey === input.idempotencyKey);
      if (existing) {
        if (!isMatchingIdempotentReplay(existing, input)) {
          throw new IdempotencyConflictError();
        }
        result = { order: existing, duplicate: true };
        return documents;
      }

      const aggregated = new Map<
        string,
        {
          product: Product;
          size: string;
          color: string;
          variantId: string;
          qty: number;
          customRequest?: string;
        }
      >();

      for (const item of input.items) {
        const product = products.find(
          (p) =>
            p.published &&
            (p.slug === item.slug || Boolean(p.legacySlugs?.includes(item.slug))),
        );
        if (!product) throw new Error(`Unknown product in cart: ${item.slug}`);
        if (product.price === null || product.price === undefined || !Number.isFinite(product.price) || product.price <= 0) {
          throw new Error(`${product.name} is not available for purchase yet.`);
        }
        if (!product.sizes.includes(item.size)) {
          throw new Error(`Invalid size for ${product.name}.`);
        }
        if (product.colors.length > 0 && !product.colors.includes(item.color)) {
          throw new Error(`Invalid colour for ${product.name}.`);
        }
        const key = `${product.slug}\u0000${item.size}\u0000${item.color}`;
        const current = aggregated.get(key);
        if (current) {
          current.qty += item.qty;
          if (!current.customRequest && item.customRequest?.trim()) {
            current.customRequest = item.customRequest.trim();
          }
        } else {
          aggregated.set(key, {
            product,
            size: item.size,
            color: item.color,
            variantId: item.variantId || variantIdFor(product.slug, item.size, item.color),
            qty: item.qty,
            customRequest: item.customRequest?.trim() || undefined,
          });
        }
      }

      const items: OrderItem[] = [];
      for (const line of aggregated.values()) {
        const available = availableVariantStock(line.product, line.size, line.color);
        if (line.qty > available) {
          throw new Error(
            `Not enough stock for ${line.product.name} (${line.size}, ${line.color}).`,
          );
        }
        items.push({
          slug: line.product.slug,
          name: line.product.name,
          size: line.size,
          color: line.color,
          variantId: line.variantId,
          qty: line.qty,
          unitPrice: line.product.price as number,
          customRequest: line.customRequest,
        });
      }

      const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
      const deliveryCharge = chargeForCity(input.city, cfg.deliveryCharges);
      const total = subtotal + deliveryCharge;
      const orderNumber = await uniqueOrderNumber(orders);

      const bytes = Buffer.from(await input.proof.arrayBuffer());
      const sniffed = sniffImageType(bytes) ?? input.proof.type;
      const ext = ALLOWED_PROOF_TYPES[sniffed] ?? ".jpg";
      const proofName = `${orderNumber}-${Date.now()}${ext}`;
      const proofStorage = await savePrivatePaymentProof(proofName, bytes, sniffed);

      const now = new Date().toISOString();
      const order: OrderRecord = {
        orderNumber,
        idempotencyKey: input.idempotencyKey,
        idempotencyFingerprint: createOrderRequestFingerprint(input),
        createdAt: now,
        customer: {
          fullName: input.fullName.trim(),
          email: input.email.trim().toLowerCase(),
          phone: input.phone.trim(),
          address: input.address.trim(),
          city: input.city.trim(),
          instructions: input.instructions?.trim() || undefined,
        },
        items,
        subtotal,
        deliveryCharge,
        total,
        payment: {
          method: input.paymentMethod,
          proofFile: proofName,
          proofStorage,
          status: "pending",
        },
        status: "payment_pending_verification",
        statusHistory: [
          { status: "payment_pending_verification", at: now, note: "Order placed online." },
        ],
        courier: { name: null, trackingNumber: null, trackingUrl: null },
        pendingEvents: [{ type: "order_created", queuedAt: now }],
      };

      orders.push(order);
      documents.orders = orders;
      result = { order, duplicate: false };
      return documents;
    },
  );

  if (!result) throw new Error("Could not save the order.");
  return result;
}

export async function lookupOrder(
  orderNumber: string,
  email: string,
): Promise<OrderRecord | null> {
  const orders = await readOrders();
  const normalised = email.trim().toLowerCase();
  const order = orders.find(
    (o) =>
      o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase() &&
      o.customer.email === normalised,
  );
  return order ?? null;
}

export async function findOrder(
  orderNumber: string,
): Promise<OrderRecord | null> {
  const orders = await readOrders();
  return (
    orders.find(
      (o) => o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase(),
    ) ?? null
  );
}

/** Mutate one order inside the store; returns the updated record. */
export async function updateOrder(
  orderNumber: string,
  mutate: (order: OrderRecord) => void | Promise<void>,
): Promise<OrderRecord | null> {
  let updated: OrderRecord | null = null;
  await updateJson<OrderRecord[]>(ORDERS_KEY, [], async (orders) => {
    const order = orders.find(
      (o) => o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase(),
    );
    if (!order) return orders;
    await mutate(order);
    updated = order;
    return orders;
  });
  return updated;
}

/** Rate limit for order creation (durable when a database is configured). */
const RATE_LIMIT = 5;
const WINDOW_MS = 10 * 60 * 1000;

export async function isRateLimited(key: string): Promise<boolean> {
  return rateLimit(key, RATE_LIMIT, WINDOW_MS);
}
