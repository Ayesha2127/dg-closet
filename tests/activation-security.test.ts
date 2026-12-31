import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

import { POST as activate } from "@/app/api/admin/activate/route";
import { readAdmin } from "@/lib/server/admin";
import { getTrustedClientIp } from "@/lib/server/client-ip";

const NOW = new Date().toISOString();

function writeAdminFixture(value: unknown) {
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "admin.json"), JSON.stringify(value, null, 2));
}

function request(key: string, email: string, userAgent: string) {
  return new Request("http://localhost/api/admin/activate", {
    method: "POST",
    headers: { "Content-Type": "application/json", "user-agent": userAgent },
    body: JSON.stringify({ key, name: "Test Owner", email }),
  });
}

describe("activation lifecycle security", () => {
  beforeEach(() => {
    cookieJar.clear();
    process.env.ADMIN_ACTIVATION_KEY = "test-bootstrap-secret";
    delete process.env.TRUST_PROXY;
    delete process.env.TRUSTED_PROXY_HOPS;
    delete process.env.CLIENT_IP_HEADER;
  });

  afterEach(() => {
    delete process.env.ADMIN_ACTIVATION_KEY;
    delete process.env.TRUST_PROXY;
    delete process.env.TRUSTED_PROXY_HOPS;
    delete process.env.CLIENT_IP_HEADER;
  });

  it("preserves first-install owner bootstrap", async () => {
    writeAdminFixture({
      pepper: "test-pepper",
      activationKey: { hash: null, rotatedAt: null, state: "uninitialized" },
      users: [],
      sessions: [],
    });
    const res = await activate(request("test-bootstrap-secret", "first@example.com", "bootstrap-test"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user.role).toBe("owner");
    expect(cookieJar.has("dg_admin_session")).toBe(true);
    const store = await readAdmin();
    expect(store.activationKey.state).toBe("active");
    expect(store.users).toHaveLength(1);
  });

  it("does not silently re-enable explicitly disabled activation", async () => {
    writeAdminFixture({
      pepper: "test-pepper",
      activationKey: {
        hash: null,
        rotatedAt: NOW,
        state: "disabled",
        disabledAt: NOW,
        bootstrappedAt: NOW,
      },
      users: [
        {
          id: "owner-1",
          name: "Owner",
          email: "owner@example.com",
          role: "owner",
          permissions: ["orders.view", "team.manage", "settings.manage"],
          active: true,
          channels: { dashboard: true, email: true, push: false },
          createdAt: NOW,
          createdBy: null,
        },
      ],
      sessions: [],
    });
    const res = await activate(request("test-bootstrap-secret", "owner@example.com", "disabled-test"));
    expect(res.status).toBe(403);
    expect(cookieJar.has("dg_admin_session")).toBe(false);
    const store = await readAdmin();
    expect(store.activationKey.state).toBe("disabled");
    expect(store.activationKey.hash).toBeNull();
  });

  it("treats an existing user store without an activation hash as disabled", async () => {
    writeAdminFixture({
      pepper: "test-pepper",
      users: [
        {
          id: "owner-1",
          name: "Owner",
          email: "owner@example.com",
          role: "owner",
          permissions: ["orders.view", "team.manage", "settings.manage"],
          active: true,
          channels: { dashboard: true, email: true, push: false },
          createdAt: NOW,
          createdBy: null,
        },
      ],
      sessions: [],
    });
    const store = await readAdmin();
    expect(store.activationKey.state).toBe("disabled");
  });

  it("rejects an invalid activation key without creating a session", async () => {
    writeAdminFixture({
      pepper: "test-pepper",
      activationKey: { hash: null, rotatedAt: null, state: "uninitialized" },
      users: [],
      sessions: [],
    });
    const res = await activate(request("wrong-key", "invalid@example.com", "invalid-test"));
    expect(res.status).toBe(403);
    expect(cookieJar.has("dg_admin_session")).toBe(false);
  });
});

describe("trusted proxy IP handling", () => {
  afterEach(() => {
    delete process.env.TRUST_PROXY;
    delete process.env.TRUSTED_PROXY_HOPS;
    delete process.env.CLIENT_IP_HEADER;
  });

  it("ignores forwarded headers unless proxy trust is explicitly configured", () => {
    const req = new Request("http://localhost", {
      headers: { "x-forwarded-for": "203.0.113.9, 198.51.100.7" },
    });
    expect(getTrustedClientIp(req)).toBeNull();
  });

  it("uses the rightmost client address for one trusted proxy and ignores spoofed leftmost input", () => {
    process.env.TRUST_PROXY = "true";
    process.env.TRUSTED_PROXY_HOPS = "1";
    const req = new Request("http://localhost", {
      headers: { "x-forwarded-for": "192.0.2.123, 198.51.100.7" },
    });
    expect(getTrustedClientIp(req)).toBe("198.51.100.7");
  });

  it("supports the explicitly configured Vercel proxy header", () => {
    process.env.TRUST_PROXY = "vercel";
    const req = new Request("http://localhost", {
      headers: { "x-vercel-forwarded-for": "203.0.113.42" },
    });
    expect(getTrustedClientIp(req)).toBe("203.0.113.42");
  });
});
