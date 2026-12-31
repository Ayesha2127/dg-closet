import crypto from "crypto";
import type { Product } from "@/lib/catalog/types";
import {
  findProductVariant,
  variantIdFor,
} from "@/lib/catalog/variants";
import type { OrderRecord } from "@/lib/orders";

export type OrderStockEntry = {
  id: string;
  type: "deduction" | "restoration";
  productSlug: string;
  variantId: string;
  size: string;
  color: string;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  at: string;
  actorId: string | null;
  actorEmail: string | null;
  deductionId?: string;
};

export type InventoryMovement = {
  id: string;
  type: "payment_verified_deduction" | "verified_order_cancellation_restock";
  productSlug: string;
  variantId: string;
  size: string;
  color: string;
  previousQuantity: number;
  quantityChanged: number;
  newQuantity: number;
  orderNumber: string;
  actorId: string | null;
  actorEmail: string | null;
  at: string;
  deductionId?: string;
};

export type InventoryFile = { movements: InventoryMovement[] };

export class InventoryStockError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "InventoryStockError";
  }
}

function movementId(): string {
  return crypto.randomUUID();
}

function aggregateOrderItems(order: OrderRecord) {
  const aggregated = new Map<
    string,
    { productSlug: string; size: string; color: string; variantId: string; quantity: number }
  >();
  for (const item of order.items) {
    const key = `${item.slug}\u0000${item.size}\u0000${item.color}`;
    const existing = aggregated.get(key);
    if (existing) {
      existing.quantity += item.qty;
    } else {
      aggregated.set(key, {
        productSlug: item.slug,
        size: item.size,
        color: item.color,
        variantId: item.variantId ?? variantIdFor(item.slug, item.size, item.color),
        quantity: item.qty,
      });
    }
  }
  return [...aggregated.values()];
}

export function applyStockDeduction(input: {
  order: OrderRecord;
  products: Product[];
  movements: InventoryMovement[];
  actorId: string;
  actorEmail: string;
  now: string;
}): {
  products: Product[];
  movements: InventoryMovement[];
  order: OrderRecord;
  changed: boolean;
} {
  const { order, actorId, actorEmail, now } = input;
  if (order.stockLedger?.some((entry) => entry.type === "deduction")) {
    return {
      products: input.products,
      movements: input.movements,
      order,
      changed: false,
    };
  }

  const products = input.products;
  const movements = input.movements;
  const requested = aggregateOrderItems(order);
  const planned: Array<{
    product: Product;
    variantId: string;
    size: string;
    color: string;
    quantity: number;
    previousQuantity: number;
  }> = [];

  for (const line of requested) {
    const product = products.find(
      (p) => p.slug === line.productSlug || Boolean(p.legacySlugs?.includes(line.productSlug)),
    );
    if (!product) {
      throw new InventoryStockError(
        "product_missing",
        "A product in this order no longer exists. Payment cannot be verified automatically.",
        { productSlug: line.productSlug },
      );
    }

    if (product.inventoryMode === "variant") {
      const variant = findProductVariant(product, line.size, line.color);
      const available = typeof variant?.stock === "number" ? variant.stock : 0;
      if (line.quantity > available) {
        throw new InventoryStockError(
          "insufficient_stock",
          `Insufficient stock for ${product.name} (${line.size}, ${line.color}). Available: ${available}; required: ${line.quantity}.`,
          {
            productSlug: product.slug,
            variantId: variant?.id ?? line.variantId,
            size: line.size,
            color: line.color,
            available,
            required: line.quantity,
          },
        );
      }
      planned.push({
        product,
        variantId: variant?.id ?? line.variantId,
        size: line.size,
        color: line.color,
        quantity: line.quantity,
        previousQuantity: available,
      });
    } else {
      if (line.quantity > product.stock) {
        throw new InventoryStockError(
          "insufficient_stock",
          `Insufficient stock for ${product.name}. Available: ${product.stock}; required: ${line.quantity}.`,
          {
            productSlug: product.slug,
            variantId: line.variantId,
            size: line.size,
            color: line.color,
            available: product.stock,
            required: line.quantity,
            inventoryMode: "legacy",
          },
        );
      }
      planned.push({
        product,
        variantId: line.variantId,
        size: line.size,
        color: line.color,
        quantity: line.quantity,
        previousQuantity: product.stock,
      });
    }
  }

  const orderEntries: OrderStockEntry[] = [];
  const newMovements: InventoryMovement[] = [];
  for (const item of planned) {
    const newQuantity = item.previousQuantity - item.quantity;
    if (item.product.inventoryMode === "variant") {
      item.product.variants = (item.product.variants ?? []).map((variant) =>
        variant.size === item.size && variant.color === item.color
          ? { ...variant, stock: newQuantity }
          : variant,
      );
      item.product.stock = item.product.variants.reduce(
        (sum, variant) => sum + (typeof variant.stock === "number" ? variant.stock : 0),
        0,
      );
    } else {
      item.product.stock = newQuantity;
    }
    const entryId = movementId();
    orderEntries.push({
      id: entryId,
      type: "deduction",
      productSlug: item.product.slug,
      variantId: item.variantId,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      previousQuantity: item.previousQuantity,
      newQuantity,
      at: now,
      actorId,
      actorEmail,
    });
    newMovements.push({
      id: entryId,
      type: "payment_verified_deduction",
      productSlug: item.product.slug,
      variantId: item.variantId,
      size: item.size,
      color: item.color,
      previousQuantity: item.previousQuantity,
      quantityChanged: -item.quantity,
      newQuantity,
      orderNumber: order.orderNumber,
      actorId,
      actorEmail,
      at: now,
    });
  }

  order.stockLedger = [...(order.stockLedger ?? []), ...orderEntries];
  movements.push(...newMovements);
  return { products, movements, order, changed: true };
}

export function applyStockRestoration(input: {
  order: OrderRecord;
  products: Product[];
  movements: InventoryMovement[];
  actorId: string;
  actorEmail: string;
  now: string;
}): {
  products: Product[];
  movements: InventoryMovement[];
  order: OrderRecord;
  changed: boolean;
} {
  const { order, actorId, actorEmail, now } = input;
  const deductions = (order.stockLedger ?? []).filter((entry) => entry.type === "deduction");
  if (deductions.length === 0) {
    return { products: input.products, movements: input.movements, order, changed: false };
  }

  const restoredDeductionIds = new Set(
    (order.stockLedger ?? [])
      .filter((entry) => entry.type === "restoration" && entry.deductionId)
      .map((entry) => entry.deductionId),
  );
  const pending = deductions.filter((entry) => !restoredDeductionIds.has(entry.id));
  if (pending.length === 0) {
    return { products: input.products, movements: input.movements, order, changed: false };
  }

  const planned: Array<{
    deduction: OrderStockEntry;
    product: Product;
    previousQuantity: number;
    newQuantity: number;
  }> = [];

  for (const deduction of pending) {
    const product = input.products.find(
      (p) =>
        p.slug === deduction.productSlug ||
        Boolean(p.legacySlugs?.includes(deduction.productSlug)),
    );
    if (!product) {
      throw new InventoryStockError(
        "product_missing",
        "A product in this order no longer exists. Stock restoration requires admin review.",
        { productSlug: deduction.productSlug },
      );
    }

    if (product.inventoryMode === "variant") {
      const variant = findProductVariant(product, deduction.size, deduction.color);
      if (!variant) {
        throw new InventoryStockError(
          "variant_missing",
          "A variant in this order no longer exists. Stock restoration requires admin review.",
          { productSlug: deduction.productSlug, variantId: deduction.variantId },
        );
      }
      const previousQuantity = typeof variant.stock === "number" ? variant.stock : 0;
      planned.push({
        deduction,
        product,
        previousQuantity,
        newQuantity: previousQuantity + deduction.quantity,
      });
    } else {
      planned.push({
        deduction,
        product,
        previousQuantity: product.stock,
        newQuantity: product.stock + deduction.quantity,
      });
    }
  }

  const orderEntries: OrderStockEntry[] = [];
  const newMovements: InventoryMovement[] = [];
  for (const item of planned) {
    if (item.product.inventoryMode === "variant") {
      item.product.variants = (item.product.variants ?? []).map((variant) =>
        variant.size === item.deduction.size && variant.color === item.deduction.color
          ? { ...variant, stock: item.newQuantity }
          : variant,
      );
      item.product.stock = item.product.variants.reduce(
        (sum, variant) => sum + (typeof variant.stock === "number" ? variant.stock : 0),
        0,
      );
    } else {
      item.product.stock = item.newQuantity;
    }
    const entryId = movementId();
    orderEntries.push({
      id: entryId,
      type: "restoration",
      productSlug: item.deduction.productSlug,
      variantId: item.deduction.variantId,
      size: item.deduction.size,
      color: item.deduction.color,
      quantity: item.deduction.quantity,
      previousQuantity: item.previousQuantity,
      newQuantity: item.newQuantity,
      at: now,
      actorId,
      actorEmail,
      deductionId: item.deduction.id,
    });
    newMovements.push({
      id: entryId,
      type: "verified_order_cancellation_restock",
      productSlug: item.deduction.productSlug,
      variantId: item.deduction.variantId,
      size: item.deduction.size,
      color: item.deduction.color,
      previousQuantity: item.previousQuantity,
      quantityChanged: item.deduction.quantity,
      newQuantity: item.newQuantity,
      orderNumber: order.orderNumber,
      actorId,
      actorEmail,
      at: now,
      deductionId: item.deduction.id,
    });
  }

  order.stockLedger = [...(order.stockLedger ?? []), ...orderEntries];
  input.movements.push(...newMovements);
  return { products: input.products, movements: input.movements, order, changed: true };
}
