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

import {
  createSession,
  getSessionUser,
  revokeSessionById,
} from "@/lib/server/session";
import { hashToken, readAdmin, updateAdminStore } from "@/lib/server/admin";
import { ALL_PERMISSIONS } from "@/lib/permissions";

const NOW = Date.now();
const OLD = new Date(NOW - 10 * 60_000).toISOString();
const FUTURE = new Date(NOW + 86_400_000).toISOString();

function writeFixture() {
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "admin.json"),
    JSON.stringify(
      {
        pepper: "test-pepper",
        activationKey: { hash: null, rotatedAt: null, state: "uninitialized" },
        users: [
          {
            id: "owner-1",
            name: "Owner",
            email: "owner@example.com",
            role: "owner",
            permissions: [...ALL_PERMISSIONS],
            active: true,
            channels: { dashboard: true, email: true, push: false },
            createdAt: new Date(NOW).toISOString(),
            createdBy: null,
          },
        ],
        sessions: [
          {
            id: "session-1",
            tokenHash: hashToken("owner-token"),
            userId: "owner-1",
            userAgent: "vitest",
            createdAt: new Date(NOW - 20 * 60_000).toISOString(),
            lastSeenAt: OLD,
            expiresAt: FUTURE,
            revokedAt: null,
          },
        ],
      },
      null,
      2,
    ),
  );
}

describe("session and admin-store atomicity", () => {
  beforeEach(() => {
    cookieJar.clear();
    cookieJar.set("dg_admin_session", "owner-token");
    writeFixture();
  });

  it("does not revive a revoked session during a stale last-seen refresh", async () => {
    const results = await Promise.all([
      getSessionUser(),
      revokeSessionById("session-1"),
    ]);
    expect(results[1]).toBe(true);
    const store = await readAdmin();
    expect(store.sessions[0].revokedAt).not.toBeNull();
    expect(await getSessionUser()).toBeNull();
  });

  it("serialises concurrent session creation and account deactivation", async () => {
    cookieJar.clear();
    await Promise.all([
      createSession("owner-1", "new-device"),
      updateAdminStore((store) => {
        const user = store.users[0];
        user.active = false;
        for (const session of store.sessions) session.revokedAt = new Date().toISOString();
        return store;
      }),
    ]);
    const store = await readAdmin();
    expect(store.users[0].active).toBe(false);
    expect(store.sessions.every((s) => s.revokedAt !== null)).toBe(true);
    expect(await getSessionUser()).toBeNull();
  });

  it("keeps the existing idle and absolute expiry policy", async () => {
    const store = await readAdmin();
    const before = store.sessions[0];
    await getSessionUser();
    const after = (await readAdmin()).sessions[0];
    expect(new Date(after.expiresAt).getTime()).toBeLessThanOrEqual(
      new Date(before.createdAt).getTime() + 90 * 24 * 60 * 60 * 1000,
    );
    expect(new Date(after.expiresAt).getTime()).toBeGreaterThan(NOW);
  });
});
