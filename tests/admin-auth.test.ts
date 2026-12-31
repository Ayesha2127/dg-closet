import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";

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

import { requirePermission, type AuthContext } from "@/lib/server/session";
import { hashToken } from "@/lib/server/admin";
import { ALL_PERMISSIONS, ROLE_PERMISSIONS } from "@/lib/permissions";

const NOW = new Date().toISOString();
const FUTURE = new Date(Date.now() + 86_400_000).toISOString();
const PAST = new Date(Date.now() - 60_000).toISOString();

function session(id: string, token: string, userId: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    tokenHash: hashToken(token),
    userId,
    userAgent: "vitest",
    createdAt: NOW,
    lastSeenAt: NOW,
    expiresAt: FUTURE,
    revokedAt: null,
    ...overrides,
  };
}

beforeAll(() => {
  const store = {
    pepper: "test-pepper",
    activationKey: { hash: null, rotatedAt: null },
    users: [
      {
        id: "owner-1",
        name: "Owner",
        email: "owner@example.com",
        role: "owner",
        permissions: [...ALL_PERMISSIONS],
        active: true,
        channels: { dashboard: true, email: true, push: true },
        createdAt: NOW,
        createdBy: null,
      },
      {
        id: "mgr-1",
        name: "Manager",
        email: "manager@example.com",
        role: "manager",
        permissions: [...ROLE_PERMISSIONS.manager],
        active: true,
        channels: { dashboard: true, email: false, push: false },
        createdAt: NOW,
        createdBy: "owner-1",
      },
      {
        id: "off-1",
        name: "Former Staff",
        email: "off@example.com",
        role: "team",
        permissions: ["orders.view"],
        active: false,
        channels: { dashboard: true, email: false, push: false },
        createdAt: NOW,
        createdBy: "owner-1",
      },
    ],
    sessions: [
      session("s-owner", "owner-token", "owner-1"),
      session("s-mgr", "manager-token", "mgr-1"),
      session("s-revoked", "revoked-token", "owner-1", { revokedAt: NOW }),
      session("s-expired", "expired-token", "owner-1", { expiresAt: PAST }),
      session("s-inactive", "inactive-token", "off-1"),
      session("s-unknown-user", "orphan-token", "ghost-user"),
    ],
  };
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "admin.json"), JSON.stringify(store, null, 2));
});

function authenticate(token: string | null) {
  cookieJar.clear();
  if (token) cookieJar.set("dg_admin_session", token);
}

function isAuthenticated(result: unknown): result is AuthContext {
  return typeof result === "object" && result !== null && "user" in result;
}

function statusOf(result: unknown): number | null {
  return isAuthenticated(result) ? null : (result as { status: number }).status;
}

describe("admin authentication and authorization", () => {
  it("rejects anonymous requests with 401", async () => {
    authenticate(null);
    const result = await requirePermission("orders.view");
    expect(statusOf(result)).toBe(401);
  });

  it("lets the owner through for every permission", async () => {
    authenticate("owner-token");
    for (const permission of ALL_PERMISSIONS) {
      const result = await requirePermission(permission);
      expect(isAuthenticated(result)).toBe(true);
      if (isAuthenticated(result)) expect(result.user.role).toBe("owner");
    }
  });

  it("lets the manager manage orders but never the team", async () => {
    authenticate("manager-token");
    expect(isAuthenticated(await requirePermission("orders.view"))).toBe(true);
    expect(isAuthenticated(await requirePermission("payment.verify"))).toBe(true);

    const denied = await requirePermission("team.manage");
    expect(isAuthenticated(denied)).toBe(false);
    expect(statusOf(denied)).toBe(403);

    const settings = await requirePermission("settings.manage");
    expect(statusOf(settings)).toBe(403);
  });

  it("refuses deactivated accounts", async () => {
    authenticate("inactive-token");
    expect(statusOf(await requirePermission("orders.view"))).toBe(401);
  });

  it("refuses revoked sessions", async () => {
    authenticate("revoked-token");
    expect(statusOf(await requirePermission("orders.view"))).toBe(401);
  });

  it("refuses expired sessions", async () => {
    authenticate("expired-token");
    expect(statusOf(await requirePermission("orders.view"))).toBe(401);
  });

  it("refuses tokens that do not match any session", async () => {
    authenticate("not-a-real-token");
    expect(statusOf(await requirePermission("orders.view"))).toBe(401);
  });

  it("refuses sessions pointing at a missing user", async () => {
    authenticate("orphan-token");
    expect(statusOf(await requirePermission("orders.view"))).toBe(401);
  });
});
