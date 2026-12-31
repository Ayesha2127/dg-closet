import { generateVAPIDKeys, sendNotification, setVapidDetails } from "web-push";
import { readJson, updateJson } from "./store";
import { readStoreConfig } from "./store-config";
import { readAdmin } from "./admin";

export type StoredSubscription = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  createdAt: string;
  userId?: string;
  sessionId?: string;
  disabledAt?: string | null;
  updatedAt?: string;
};

type PushFile = {
  vapidKeys: { publicKey: string; privateKey: string } | null;
  subscriptions: StoredSubscription[];
};

const FILE = "push.json";

async function readPush(): Promise<PushFile> {
  const data = await readJson<Partial<PushFile>>(FILE, {});
  return {
    vapidKeys: data.vapidKeys ?? null,
    subscriptions: Array.isArray(data.subscriptions) ? data.subscriptions : [],
  };
}

export async function ensureVapidKeys(): Promise<{
  publicKey: string;
  privateKey: string;
}> {
  let result: { publicKey: string; privateKey: string } | null = null;
  await updateJson<Partial<PushFile>>(FILE, {}, (data) => {
    if (data.vapidKeys) {
      result = data.vapidKeys;
      return data;
    }
    const keys = generateVAPIDKeys();
    result = keys;
    return { ...data, vapidKeys: keys, subscriptions: data.subscriptions ?? [] };
  });
  if (!result) throw new Error("Could not initialise push keys.");
  return result;
}

async function vapidSubject(): Promise<string> {
  const cfg = await readStoreConfig();
  return cfg.contactEmail ? `mailto:${cfg.contactEmail}` : "mailto:admin@dgcloset.local";
}

export async function addSubscription(
  sub: { endpoint?: string; keys?: { p256dh?: string; auth?: string } },
  context: { userId: string; sessionId: string },
): Promise<boolean> {
  if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) return false;
  const now = new Date().toISOString();
  await updateJson<Partial<PushFile>>(FILE, {}, (data) => {
    const subscriptions = Array.isArray(data.subscriptions) ? data.subscriptions : [];
    const existing = subscriptions.findIndex((s) => s.endpoint === sub.endpoint);
    const subscription: StoredSubscription = {
      endpoint: sub.endpoint!,
      keys: { p256dh: sub.keys!.p256dh!, auth: sub.keys!.auth! },
      createdAt: now,
      userId: context.userId,
      sessionId: context.sessionId,
      disabledAt: null,
      updatedAt: now,
    };
    if (existing >= 0) subscriptions[existing] = subscription;
    else subscriptions.push(subscription);
    return { ...data, vapidKeys: data.vapidKeys ?? null, subscriptions };
  });
  return true;
}

export async function removeSubscription(
  endpoint: string,
  context: { userId: string; sessionId: string },
): Promise<boolean> {
  let removed = false;
  await updateJson<Partial<PushFile>>(FILE, {}, (data) => {
    const subscriptions = Array.isArray(data.subscriptions) ? data.subscriptions : [];
    const next = subscriptions.filter((s) => {
      const owned =
        (s.userId === context.userId && s.sessionId === context.sessionId) ||
        (!s.userId && !s.sessionId);
      if (s.endpoint === endpoint && owned) {
        removed = true;
        return false;
      }
      return true;
    });
    return { ...data, vapidKeys: data.vapidKeys ?? null, subscriptions: next };
  });
  return removed;
}

export async function subscriptionCount(userId: string, sessionId: string): Promise<number> {
  const data = await readPush();
  return data.subscriptions.filter(
    (s) => !s.disabledAt && s.userId === userId && s.sessionId === sessionId,
  ).length;
}

export async function disablePushSubscriptionsForSession(sessionId: string): Promise<void> {
  const now = new Date().toISOString();
  await updateJson<Partial<PushFile>>(FILE, {}, (data) => {
    const subscriptions = (data.subscriptions ?? []).map((s) =>
      s.sessionId === sessionId ? { ...s, disabledAt: now, updatedAt: now } : s,
    );
    return { ...data, vapidKeys: data.vapidKeys ?? null, subscriptions };
  });
}

export async function disablePushSubscriptionsForUser(userId: string): Promise<void> {
  const now = new Date().toISOString();
  await updateJson<Partial<PushFile>>(FILE, {}, (data) => {
    const subscriptions = (data.subscriptions ?? []).map((s) =>
      s.userId === userId ? { ...s, disabledAt: now, updatedAt: now } : s,
    );
    return { ...data, vapidKeys: data.vapidKeys ?? null, subscriptions };
  });
}

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
};

export async function sendPushToAll(payload: PushPayload): Promise<void> {
  try {
    const data = await readPush();
    if (!data.vapidKeys || data.subscriptions.length === 0) return;

    const adminStore = await readAdmin();
    const eligibleUsers = new Map(
      adminStore.users
        .filter(
          (user) =>
            user.active &&
            user.permissions.includes("orders.view") &&
            user.channels.push,
        )
        .map((user) => [user.id, user]),
    );
    const validSessions = new Set(
      adminStore.sessions
        .filter((session) => !session.revokedAt && new Date(session.expiresAt).getTime() > Date.now())
        .map((session) => session.id),
    );

    setVapidDetails(await vapidSubject(), data.vapidKeys.publicKey, data.vapidKeys.privateKey);
    const message = JSON.stringify(payload);
    const stale: string[] = [];

    await Promise.all(
      data.subscriptions.map(async (sub) => {
        const ownedActiveDevice =
          !sub.disabledAt &&
          Boolean(sub.userId && eligibleUsers.has(sub.userId)) &&
          Boolean(sub.sessionId && validSessions.has(sub.sessionId));
        if (!ownedActiveDevice) {
          stale.push(sub.endpoint);
          return;
        }
        try {
          await sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, message);
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) stale.push(sub.endpoint);
          else console.error("Push send failed:", status ?? err);
        }
      }),
    );

    if (stale.length > 0) {
      await updateJson<Partial<PushFile>>(FILE, {}, (current) => {
        const subscriptions = (current.subscriptions ?? []).filter(
          (sub) => !stale.includes(sub.endpoint),
        );
        return { ...current, vapidKeys: current.vapidKeys ?? data.vapidKeys, subscriptions };
      });
    }
  } catch (err) {
    console.error("sendPushToAll failed:", err);
  }
}
