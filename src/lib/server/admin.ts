import crypto from "crypto";
import { readJson, updateJson } from "./store";
import type { PublicAdminUser } from "../permissions";

export {
  ALL_PERMISSIONS,
  ROLES,
  ROLE_PERMISSIONS,
  permissionsFor,
  hasPermission,
  isRole,
  isPermission,
} from "../permissions";
export type { Permission, Role, PublicAdminUser } from "../permissions";

export type AdminUser = PublicAdminUser & {
  createdAt: string;
  createdBy: string | null;
};

export type AdminSession = {
  id: string;
  tokenHash: string;
  userId: string;
  userAgent: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  revokedAt: string | null;
};

export type ActivationKeyState = "uninitialized" | "active" | "disabled";

export type AdminStore = {
  pepper: string;
  activationKey: {
    hash: string | null;
    rotatedAt: string | null;
    state: ActivationKeyState;
    bootstrappedAt: string | null;
    disabledAt: string | null;
  };
  users: AdminUser[];
  sessions: AdminSession[];
};

const ADMIN_FILE = "admin.json";
const SESSION_IDLE_MS = 30 * 24 * 60 * 60 * 1000;
const SESSION_ABSOLUTE_MS = 90 * 24 * 60 * 60 * 1000;

export function newId(): string {
  return crypto.randomUUID();
}

function normalizeAdminStore(partial: Partial<AdminStore>): AdminStore {
  const users = Array.isArray(partial.users) ? partial.users : [];
  const sessions = Array.isArray(partial.sessions) ? partial.sessions : [];
  const rawKey = partial.activationKey;
  let state: ActivationKeyState;

  if (
    rawKey?.state === "uninitialized" ||
    rawKey?.state === "active" ||
    rawKey?.state === "disabled"
  ) {
    state = rawKey.state;
  } else if (rawKey?.hash) {
    state = "active";
  } else if (rawKey?.rotatedAt || users.length > 0) {
    state = "disabled";
  } else {
    state = "uninitialized";
  }

  const rawHash = rawKey?.hash ?? null;
  if (state === "active" && !rawHash) {
    state = users.length > 0 ? "disabled" : "uninitialized";
  }
  if (state === "disabled" && rawHash) {
    state = "active";
  }

  const hash = state === "disabled" ? null : rawHash;
  const rotatedAt = rawKey?.rotatedAt ?? null;

  return {
    pepper: partial.pepper ?? crypto.randomBytes(16).toString("hex"),
    activationKey: {
      hash,
      rotatedAt,
      state,
      bootstrappedAt:
        rawKey?.bootstrappedAt ?? (hash ? rotatedAt : null),
      disabledAt:
        state === "disabled" ? (rawKey?.disabledAt ?? rotatedAt) : null,
    },
    users,
    sessions,
  };
}

export async function readAdmin(): Promise<AdminStore> {
  const partial = await readJson<Partial<AdminStore>>(ADMIN_FILE, {});
  const store = normalizeAdminStore(partial);
  if (!partial.pepper) {
    await updateJson<Partial<AdminStore>>(ADMIN_FILE, {}, (current) => {
      const normalized = normalizeAdminStore(current);
      if (current.pepper) return normalized;
      return { ...normalized, pepper: store.pepper };
    });
  }
  return store;
}

export async function updateAdminStore(
  mutate: (store: AdminStore) => AdminStore | void | Promise<AdminStore | void>,
): Promise<AdminStore> {
  let updated = normalizeAdminStore({});
  await updateJson<Partial<AdminStore>>(ADMIN_FILE, {}, async (current) => {
    const store = normalizeAdminStore(current);
    const next = await mutate(store);
    updated = normalizeAdminStore(next ?? store);
    return updated;
  });
  return updated;
}

export async function writeAdmin(store: AdminStore): Promise<void> {
  await updateJson<Partial<AdminStore>>(ADMIN_FILE, {}, () =>
    normalizeAdminStore(store),
  );
}

export function hashKey(key: string, pepper: string): string {
  return crypto.createHash("sha256").update(`${pepper}:${key}`).digest("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

export function verifyActivationKey(store: AdminStore, key: string): boolean {
  if (store.activationKey.state === "disabled" || !store.activationKey.hash || !key) {
    return false;
  }
  return safeEqual(hashKey(key, store.pepper), store.activationKey.hash);
}

export function setActivationKey(store: AdminStore, key: string): void {
  const now = new Date().toISOString();
  store.activationKey = {
    hash: hashKey(key, store.pepper),
    rotatedAt: now,
    state: "active",
    bootstrappedAt: store.activationKey.bootstrappedAt ?? now,
    disabledAt: null,
  };
}

export function disableActivationKey(store: AdminStore): void {
  const now = new Date().toISOString();
  store.activationKey = {
    hash: null,
    rotatedAt: now,
    state: "disabled",
    bootstrappedAt: store.activationKey.bootstrappedAt,
    disabledAt: now,
  };
}

export function activationIsActive(store: AdminStore): boolean {
  return store.activationKey.state === "active" && Boolean(store.activationKey.hash);
}

export function sessionExpiry(createdAt?: string): string {
  const cap = createdAt
    ? new Date(createdAt).getTime() + SESSION_ABSOLUTE_MS
    : Number.POSITIVE_INFINITY;
  return new Date(Math.min(Date.now() + SESSION_IDLE_MS, cap)).toISOString();
}

export const SESSION_TTL_SECONDS = SESSION_ABSOLUTE_MS / 1000;

export { rateLimit } from "./rate-limit";

export function publicUser(user: AdminUser): PublicAdminUser {
  const { id, name, email, role, permissions, active, channels } = user;
  return { id, name, email, role, permissions, active, channels };
}

export function isOwner(user: Pick<PublicAdminUser, "role">): boolean {
  return user.role === "owner";
}
