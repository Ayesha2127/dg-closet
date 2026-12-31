import { hasPermission, type PublicAdminUser } from "@/lib/permissions";
import type { Collection, Product } from "@/lib/catalog/types";
import { getCatalog } from "@/lib/catalog";
import { updateJsonDocuments } from "./store";
import type { OrderRecord } from "@/lib/orders";
import {
  applyStockRestoration,
  InventoryStockError,
  type InventoryFile,
} from "./inventory";

export class OrderCancellationError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "OrderCancellationError";
  }
}

const CANCELLABLE_STATUSES = [
  "payment_pending_verification",
  "payment_rejected",
  "payment_verified",
  "confirmed",
] as const;

export async function cancelOrderWithStockRestoration(input: {
  orderNumber: string;
  actor: PublicAdminUser;
  note?: string;
}): Promise<{ order: OrderRecord; changed: boolean; restocked: boolean }> {
  const { orderNumber, actor } = input;
  if (!actor.active || !hasPermission(actor, "orders.update")) {
    throw new OrderCancellationError(
      403,
      "orders_update_required",
      "You do not have permission to cancel orders.",
    );
  }

  const note = input.note?.trim() || undefined;
  if (note && note.length > 1000) {
    throw new OrderCancellationError(400, "invalid_note", "The note is too long.");
  }

  await getCatalog().listProducts({ includeUnpublished: true });
  let resultOrder: OrderRecord | null = null;
  let changed = false;
  let restocked = false;
  let failure: OrderCancellationError | null = null;

  await updateJsonDocuments<{
    orders: OrderRecord[];
    catalog: { products: Product[]; collections: Collection[] };
    inventory: InventoryFile;
  }>(
    ["orders.json", "catalog.json", "inventory.json"],
    {
      orders: [],
      catalog: { products: [], collections: [] },
      inventory: { movements: [] },
    },
    async (documents) => {
      const orders = Array.isArray(documents.orders) ? documents.orders : [];
      const order = orders.find(
        (o) => o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase(),
      );
      if (!order) {
        failure = new OrderCancellationError(404, "order_not_found", "Order not found.");
        return documents;
      }
      if (order.status === "cancelled") {
        resultOrder = order;
        return documents;
      }
      if (!CANCELLABLE_STATUSES.includes(order.status as (typeof CANCELLABLE_STATUSES)[number])) {
        failure = new OrderCancellationError(
          409,
          "invalid_cancellation_transition",
          `An order with status ${order.status} cannot be cancelled.`,
        );
        return documents;
      }

      const at = new Date().toISOString();
      try {
        const stockResult = applyStockRestoration({
          order,
          products: documents.catalog?.products ?? [],
          movements: documents.inventory?.movements ?? [],
          actorId: actor.id,
          actorEmail: actor.email,
          now: at,
        });
        documents.catalog = {
          products: stockResult.products,
          collections: documents.catalog?.collections ?? [],
        };
        documents.inventory = { movements: stockResult.movements };
        restocked = stockResult.changed;
      } catch (err) {
        if (err instanceof InventoryStockError) {
          failure = new OrderCancellationError(409, err.code, err.message, err.details);
          return documents;
        }
        throw err;
      }

      order.status = "cancelled";
      order.statusHistory.push({ status: "cancelled", at });
      order.internalNotes = [
        ...(order.internalNotes ?? []),
        { at, by: actor.email, text: note || "Order cancelled." },
      ];
      order.pendingEvents = [
        ...(order.pendingEvents ?? []),
        { type: "status_change", actor, status: "cancelled", note, queuedAt: at },
      ];
      resultOrder = order;
      changed = true;
      documents.orders = orders;
      return documents;
    },
  );

  if (failure) throw failure;
  if (!resultOrder) throw new OrderCancellationError(404, "order_not_found", "Order not found.");
  return { order: resultOrder, changed, restocked };
}
