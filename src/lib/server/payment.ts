import fs from "fs/promises";
import { hasPermission, type PublicAdminUser } from "@/lib/permissions";
import {
  safeProofPath,
  type OrderRecord,
} from "@/lib/orders";
import { updateJsonDocuments } from "./store";
import {
  applyStockDeduction,
  InventoryStockError,
  type InventoryFile,
} from "./inventory";
import type { Product, Collection } from "@/lib/catalog/types";
import { getCatalog } from "@/lib/catalog";

export type PaymentDecisionOutcome = "verified" | "rejected";

export class PaymentDecisionError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "PaymentDecisionError";
  }
}

async function hasReadablePaymentProof(order: OrderRecord): Promise<boolean> {
  if (!order.payment.proofFile) return false;
  const proofPath = safeProofPath(order.payment.proofFile);
  if (!proofPath) return false;
  try {
    const stat = await fs.stat(proofPath);
    return stat.isFile() && stat.size > 0;
  } catch {
    return false;
  }
}

function appendDecisionNote(
  order: OrderRecord,
  actor: PublicAdminUser,
  at: string,
  note: string | undefined,
  fallback: string,
): void {
  order.internalNotes = [
    ...(order.internalNotes ?? []),
    { at, by: actor.email, text: note || fallback },
  ];
}

export async function applyPaymentDecision(input: {
  orderNumber: string;
  outcome: PaymentDecisionOutcome;
  actor: PublicAdminUser;
  note?: string;
}): Promise<{ order: OrderRecord; changed: boolean }> {
  const { orderNumber, outcome, actor } = input;
  if (!actor.active || !hasPermission(actor, "payment.verify")) {
    throw new PaymentDecisionError(
      403,
      "payment_permission_required",
      "You do not have permission to verify or reject payments.",
    );
  }

  const note = input.note?.trim() || undefined;
  if (note && note.length > 1000) {
    throw new PaymentDecisionError(
      400,
      "invalid_note",
      "The payment note must be 1000 characters or fewer.",
    );
  }

  await getCatalog().listProducts({ includeUnpublished: true });
  let changed = false;
  let resultOrder: OrderRecord | null = null;
  let decisionError: PaymentDecisionError | null = null;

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
        decisionError = new PaymentDecisionError(404, "order_not_found", "Order not found.");
        return documents;
      }

      const at = new Date().toISOString();
      if (outcome === "verified") {
        if (
          order.payment.status === "verified" &&
          ["payment_verified", "confirmed", "dispatched", "delivered"].includes(order.status)
        ) {
          resultOrder = order;
          return documents;
        }

        if (order.status !== "payment_pending_verification" && order.status !== "payment_rejected") {
          decisionError = new PaymentDecisionError(
            409,
            "invalid_payment_transition",
            `Payment cannot be verified while the order is ${order.status}.`,
          );
          return documents;
        }

        if (order.payment.status === "verified") {
          decisionError = new PaymentDecisionError(
            409,
            "inconsistent_payment_state",
            "The order payment state is inconsistent and requires admin review.",
          );
          return documents;
        }

        if (!(await hasReadablePaymentProof(order))) {
          decisionError = new PaymentDecisionError(
            409,
            "payment_proof_required",
            "A readable payment proof is required before payment can be verified.",
          );
          return documents;
        }

        try {
          const stockResult = applyStockDeduction({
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
        } catch (err) {
          if (err instanceof InventoryStockError) {
            decisionError = new PaymentDecisionError(
              409,
              err.code,
              err.message,
              err.details,
            );
            return documents;
          }
          throw err;
        }

        order.payment.status = "verified";
        order.status = "confirmed";
        order.statusHistory.push(
          {
            status: "payment_verified",
            at,
            note: "Payment verified by authorised admin.",
          },
          {
            status: "confirmed",
            at,
            note: "Order confirmed after payment verification.",
          },
        );
        appendDecisionNote(order, actor, at, note, "Payment verified.");
        order.pendingEvents = [
          ...(order.pendingEvents ?? []),
          { type: "payment_decision", actor, outcome: "verified", note, queuedAt: at },
        ];
        changed = true;
        resultOrder = order;
        documents.orders = orders;
        return documents;
      }

      if (order.payment.status === "rejected" && order.status === "payment_rejected") {
        resultOrder = order;
        return documents;
      }

      if (
        order.payment.status === "verified" ||
        ["payment_verified", "confirmed", "dispatched", "delivered"].includes(order.status)
      ) {
        decisionError = new PaymentDecisionError(
          409,
          "invalid_payment_transition",
          "A verified or fulfilled order cannot be rejected.",
        );
        return documents;
      }

      if (order.status !== "payment_pending_verification") {
        decisionError = new PaymentDecisionError(
          409,
          "invalid_payment_transition",
          `Payment cannot be rejected while the order is ${order.status}.`,
        );
        return documents;
      }

      order.payment.status = "rejected";
      order.status = "payment_rejected";
      order.statusHistory.push({
        status: "payment_rejected",
        at,
        note: "Payment rejected by authorised admin.",
      });
    appendDecisionNote(order, actor, at, note, "Payment rejected.");
    order.pendingEvents = [
      ...(order.pendingEvents ?? []),
      { type: "payment_decision", actor, outcome: "rejected", note, queuedAt: at },
    ];
    changed = true;
      resultOrder = order;
      documents.orders = orders;
      return documents;
    },
  );

  if (decisionError) throw decisionError;
  if (!resultOrder) {
    throw new PaymentDecisionError(404, "order_not_found", "Order not found.");
  }
  return { order: resultOrder, changed };
}
