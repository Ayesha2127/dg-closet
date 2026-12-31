import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookieJar } = vi.hoisted(() => ({ cookieJar: new Map<string, string>() }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name) as string } : undefined,
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
}));

import { PATCH as orderPatch } from "@/app/api/admin/orders/[orderNumber]/route";
import { POST as teamPost } from "@/app/api/admin/team/route";
import { PATCH as teamPatch } from "@/app/api/admin/team/[id]/route";
import { DELETE as sessionDelete } from "@/app/api/admin/sessions/[id]/route";
import { GET as notificationsGet } from "@/app/api/admin/notifications/route";
import { hashKey, hashToken, readAdmin } from "@/lib/server/admin";
import { ALL_PERMISSIONS, ROLE_PERMISSIONS } from "@/lib/permissions";
import type { OrderRecord } from "@/lib/orders";

const NOW = "2026-12-30T10:00:00.000Z";
const FUTURE = new Date(Date.now() + 86_400_000).toISOString();
const ACTIVATION_KEY = "owner-key";
const PEPPER = "test-pepper";

function adminUser(
  id: string,
  role: "owner" | "manager" | "developer" | "team",
  permissions: string[],
) {
  return {
    id,
    name: id,
    email: `${id}@example.com`,
    role,
    permissions,
    active: true,
    channels: { dashboard: true, email: false, push: false },
    createdAt: NOW,
    createdBy: null,
  };
}

function session(id: string, userId: string, token: string) {
  return {
    id,
    tokenHash: hashToken(token),
    userId,
    userAgent: "vitest",
    createdAt: NOW,
    lastSeenAt: NOW,
    expiresAt: FUTURE,
    revokedAt: null,
  };
}

function pendingOrder(): OrderRecord {
  return {
    orderNumber: "DG-20261230-1234",
    idempotencyKey: "route-auth-fixture",
    createdAt: NOW,
    customer: {
      fullName: "Test Customer",
      email: "customer@example.com",
      phone: "+92 300 1234567",
      address: "Test address",
      city: "Karachi",
    },
    items: [
      { slug: "qurbat", name: "Qurbat E Qalb", size: "M", color: "Dark Green", qty: 1, unitPrice: 19500 },
    ],
    subtotal: 19500,
    deliveryCharge: 500,
    total: 20000,
    payment: { method: "bank", proofFile: "route-proof.png", status: "pending" },
    status: "payment_pending_verification",
    statusHistory: [{ status: "payment_pending_verification", at: NOW }],
    courier: { name: null, trackingNumber: null, trackingUrl: null },
  };
}

function writeFixtures() {
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(path.join(dir, "payment-proofs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "payment-proofs", "route-proof.png"), "proof");
  fs.writeFileSync(path.join(dir, "orders.json"), JSON.stringify([pendingOrder()], null, 2));
  fs.writeFileSync(path.join(dir, "notifications.json"), "[]");
  fs.writeFileSync(
    path.join(dir, "admin.json"),
    JSON.stringify(
      {
        pepper: PEPPER,
        activationKey: {
          hash: hashKey(ACTIVATION_KEY, PEPPER),
          rotatedAt: NOW,
          state: "active",
          bootstrappedAt: NOW,
          disabledAt: null,
        },
        users: [
          adminUser("owner", "owner", [...ALL_PERMISSIONS]),
          adminUser("manager", "manager", [...ROLE_PERMISSIONS.manager]),
          adminUser("updater", "team", ["orders.view", "orders.update"]),
          adminUser("viewer", "team", ["orders.view"]),
          adminUser("delegated", "manager", [...ROLE_PERMISSIONS.manager, "team.manage"]),
          adminUser("no-access", "team", []),
        ],
        sessions: [
          session("owner-session", "owner", "owner-token"),
          session("manager-session", "manager", "manager-token"),
          session("updater-session", "updater", "updater-token"),
          session("viewer-session", "viewer", "viewer-token"),
          session("delegated-session", "delegated", "delegated-token"),
          session("no-access-session", "no-access", "no-access-token"),
        ],
      },
      null,
      2,
    ),
  );
}

function authenticate(token: string) {
  cookieJar.clear();
  cookieJar.set("dg_admin_session", token);
}

function jsonRequest(url: string, method: string, body: unknown) {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("server-side authorization regression tests", () => {
  beforeEach(() => {
    cookieJar.clear();
    fs.rmSync(path.join(process.cwd(), "data", "catalog.json"), { force: true });
    fs.rmSync(path.join(process.cwd(), "data", "inventory.json"), { force: true });
    writeFixtures();
  });

  it("blocks orders.update from bypassing payment.verify through set_status", async () => {
    authenticate("updater-token");
    const res = await orderPatch(
      jsonRequest("http://localhost/api/admin/orders/DG-20261230-1234", "PATCH", {
        action: "set_status",
        status: "payment_verified",
      }),
      { params: Promise.resolve({ orderNumber: "DG-20261230-1234" }) },
    );
    expect(res.status).toBe(403);
    const orders = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "data", "orders.json"), "utf8"),
    ) as OrderRecord[];
    expect(orders[0].status).toBe("payment_pending_verification");
    expect(orders[0].payment.status).toBe("pending");
  });

  it("allows the existing manager payment.verify workflow", async () => {
    authenticate("manager-token");
    const res = await orderPatch(
      jsonRequest("http://localhost/api/admin/orders/DG-20261230-1234", "PATCH", {
        action: "verify_payment",
      }),
      { params: Promise.resolve({ orderNumber: "DG-20261230-1234" }) },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("payment_verified");
  });

  it("requires orders.update for internal notes and returns 404 for missing orders", async () => {
    authenticate("viewer-token");
    const denied = await orderPatch(
      jsonRequest("http://localhost/api/admin/orders/DG-20261230-1234", "PATCH", {
        action: "add_note",
        note: "Not allowed",
      }),
      { params: Promise.resolve({ orderNumber: "DG-20261230-1234" }) },
    );
    expect(denied.status).toBe(403);

    authenticate("updater-token");
    const missing = await orderPatch(
      jsonRequest("http://localhost/api/admin/orders/DG-20261230-9999", "PATCH", {
        action: "add_note",
        note: "Missing order",
      }),
      { params: Promise.resolve({ orderNumber: "DG-20261230-9999" }) },
    );
    expect(missing.status).toBe(404);
  });

  it("blocks delegated team managers from creating owners or escalating themselves", async () => {
    authenticate("delegated-token");
    const createOwner = await teamPost(
      jsonRequest("http://localhost/api/admin/team", "POST", {
        name: "New Owner",
        email: "new-owner@example.com",
        role: "owner",
        permissions: [...ALL_PERMISSIONS],
        confirmKey: ACTIVATION_KEY,
      }),
    );
    expect(createOwner.status).toBe(403);

    const selfEscalation = await teamPatch(
      jsonRequest("http://localhost/api/admin/team/delegated", "PATCH", {
        role: "owner",
        permissions: [...ALL_PERMISSIONS],
        confirmKey: ACTIVATION_KEY,
      }),
      { params: Promise.resolve({ id: "delegated" }) },
    );
    expect(selfEscalation.status).toBe(403);
  });

  it("prevents a delegated manager from revoking an owner session", async () => {
    authenticate("delegated-token");
    const res = await sessionDelete(
      new Request("http://localhost/api/admin/sessions/owner-session", { method: "DELETE" }),
      { params: Promise.resolve({ id: "owner-session" }) },
    );
    expect(res.status).toBe(403);
    const store = await readAdmin();
    expect(store.sessions.find((s) => s.id === "owner-session")?.revokedAt).toBeNull();
  });

  it("protects order notifications from admins without orders.view", async () => {
    authenticate("no-access-token");
    const res = await notificationsGet();
    expect(res.status).toBe(403);
  });

  it("allows the owner to create an owner account when authorised", async () => {
    authenticate("owner-token");
    const res = await teamPost(
      jsonRequest("http://localhost/api/admin/team", "POST", {
        name: "Second Owner",
        email: "second-owner@example.com",
        role: "owner",
        permissions: [...ALL_PERMISSIONS],
        confirmKey: ACTIVATION_KEY,
      }),
    );
    expect(res.status).toBe(200);
    const store = await readAdmin();
    expect(store.users.find((u) => u.email === "second-owner@example.com")?.role).toBe("owner");
  });
});
