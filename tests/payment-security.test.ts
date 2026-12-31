import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { applyPaymentDecision, PaymentDecisionError } from "@/lib/server/payment";
import { ALL_PERMISSIONS, ROLE_PERMISSIONS, type PublicAdminUser } from "@/lib/permissions";
import type { OrderRecord } from "@/lib/orders";

const NOW = "2026-12-30T10:00:00.000Z";
const owner: PublicAdminUser = {
  id: "owner-1",
  name: "Owner",
  email: "owner@example.com",
  role: "owner",
  permissions: [...ALL_PERMISSIONS],
  active: true,
  channels: { dashboard: true, email: true, push: false },
};
const updaterOnly: PublicAdminUser = {
  id: "updater-1",
  name: "Updater",
  email: "updater@example.com",
  role: "team",
  permissions: ["orders.view", "orders.update"],
  active: true,
  channels: { dashboard: true, email: false, push: false },
};
const verifier: PublicAdminUser = {
  id: "verifier-1",
  name: "Verifier",
  email: "verifier@example.com",
  role: "manager",
  permissions: [...ROLE_PERMISSIONS.manager],
  active: true,
  channels: { dashboard: true, email: true, push: false },
};

function fixture(overrides: Partial<OrderRecord> = {}): OrderRecord {
  return {
    orderNumber: "DG-20261230-1234",
    idempotencyKey: "payment-security-fixture",
    createdAt: NOW,
    customer: {
      fullName: "Test Customer",
      email: "customer@example.com",
      phone: "+92 300 1234567",
      address: "Test address, Karachi",
      city: "Karachi",
    },
    items: [
      {
        slug: "qurbat",
        name: "Qurbat E Qalb",
        size: "M",
        color: "Dark Green",
        qty: 1,
        unitPrice: 19500,
      },
    ],
    subtotal: 19500,
    deliveryCharge: 500,
    total: 20000,
    payment: { method: "bank", proofFile: "fixture-proof.png", status: "pending" },
    status: "payment_pending_verification",
    statusHistory: [{ status: "payment_pending_verification", at: NOW }],
    courier: { name: null, trackingNumber: null, trackingUrl: null },
    ...overrides,
  };
}

function saveOrder(order: OrderRecord) {
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(path.join(dir, "payment-proofs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "orders.json"), JSON.stringify([order], null, 2));
  if (order.payment.proofFile) {
    fs.writeFileSync(path.join(dir, "payment-proofs", order.payment.proofFile), "proof-bytes");
  }
}

async function expectDecisionError(
  promise: Promise<unknown>,
  status: number,
  code: string,
) {
  try {
    await promise;
    throw new Error("Expected the payment decision to fail");
  } catch (err) {
    expect(err).toBeInstanceOf(PaymentDecisionError);
    expect((err as PaymentDecisionError).status).toBe(status);
    expect((err as PaymentDecisionError).code).toBe(code);
  }
}

describe("central payment decision security", () => {
  beforeEach(() => {
    fs.rmSync(path.join(process.cwd(), "data", "catalog.json"), { force: true });
    fs.rmSync(path.join(process.cwd(), "data", "inventory.json"), { force: true });
    saveOrder(fixture());
  });

  it("requires the dedicated payment.verify permission", async () => {
    await expectDecisionError(
      applyPaymentDecision({
        orderNumber: "DG-20261230-1234",
        outcome: "verified",
        actor: updaterOnly,
      }),
      403,
      "payment_permission_required",
    );
    const stored = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "data", "orders.json"), "utf8"),
    ) as OrderRecord[];
    expect(stored[0].payment.status).toBe("pending");
    expect(stored[0].status).toBe("payment_pending_verification");
  });

  it("requires a readable proof before verification", async () => {
    saveOrder(fixture({ payment: { method: "bank", proofFile: "", status: "pending" } }));
    await expectDecisionError(
      applyPaymentDecision({
        orderNumber: "DG-20261230-1234",
        outcome: "verified",
        actor: verifier,
      }),
      409,
      "payment_proof_required",
    );
  });

  it("verifies a valid pending order and records the responsible admin", async () => {
    const result = await applyPaymentDecision({
      orderNumber: "DG-20261230-1234",
      outcome: "verified",
      actor: verifier,
      note: "Amount matched",
    });
    expect(result.changed).toBe(true);
    expect(result.order.status).toBe("payment_verified");
    expect(result.order.payment.status).toBe("verified");
    expect(result.order.internalNotes?.at(-1)).toMatchObject({
      by: verifier.email,
      text: "Amount matched",
    });
  });

  it("makes repeated verification idempotent without duplicate history", async () => {
    const first = await applyPaymentDecision({
      orderNumber: "DG-20261230-1234",
      outcome: "verified",
      actor: verifier,
    });
    const historyLength = first.order.statusHistory.length;
    const second = await applyPaymentDecision({
      orderNumber: "DG-20261230-1234",
      outcome: "verified",
      actor: owner,
    });
    expect(second.changed).toBe(false);
    expect(second.order.statusHistory).toHaveLength(historyLength);
    expect(second.order.internalNotes).toHaveLength(1);
  });

  it("preserves rejected-to-verified recovery", async () => {
    saveOrder(
      fixture({
        status: "payment_rejected",
        payment: { method: "bank", proofFile: "fixture-proof.png", status: "rejected" },
      }),
    );
    const result = await applyPaymentDecision({
      orderNumber: "DG-20261230-1234",
      outcome: "verified",
      actor: verifier,
    });
    expect(result.changed).toBe(true);
    expect(result.order.status).toBe("payment_verified");
    expect(result.order.payment.status).toBe("verified");
  });

  it("rejects pending payment and makes repeated rejection idempotent", async () => {
    const first = await applyPaymentDecision({
      orderNumber: "DG-20261230-1234",
      outcome: "rejected",
      actor: verifier,
      note: "Proof unclear",
    });
    expect(first.order.status).toBe("payment_rejected");
    expect(first.order.payment.status).toBe("rejected");
    const historyLength = first.order.statusHistory.length;
    const second = await applyPaymentDecision({
      orderNumber: "DG-20261230-1234",
      outcome: "rejected",
      actor: verifier,
    });
    expect(second.changed).toBe(false);
    expect(second.order.statusHistory).toHaveLength(historyLength);
  });

  it("prevents rejection after payment verification", async () => {
    await applyPaymentDecision({
      orderNumber: "DG-20261230-1234",
      outcome: "verified",
      actor: verifier,
    });
    await expectDecisionError(
      applyPaymentDecision({
        orderNumber: "DG-20261230-1234",
        outcome: "rejected",
        actor: verifier,
      }),
      409,
      "invalid_payment_transition",
    );
  });

  it("prevents verification after cancellation", async () => {
    saveOrder(fixture({ status: "cancelled" }));
    await expectDecisionError(
      applyPaymentDecision({
        orderNumber: "DG-20261230-1234",
        outcome: "verified",
        actor: verifier,
      }),
      409,
      "invalid_payment_transition",
    );
  });

  it("handles concurrent verification as one state transition", async () => {
    const results = await Promise.all([
      applyPaymentDecision({
        orderNumber: "DG-20261230-1234",
        outcome: "verified",
        actor: verifier,
      }),
      applyPaymentDecision({
        orderNumber: "DG-20261230-1234",
        outcome: "verified",
        actor: owner,
      }),
    ]);
    expect(results.filter((r) => r.changed)).toHaveLength(1);
    expect(results.filter((r) => !r.changed)).toHaveLength(1);
    expect(results[0].order.statusHistory).toHaveLength(2);
  });
});
