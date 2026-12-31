import { newId, readAdmin } from "./admin";
import { readJson, updateJson } from "./store";

export type Notification = {
  id: string;
  type: "new_order" | "payment_verified" | "payment_rejected" | "order_dispatched";
  title: string;
  body: string;
  orderNumber: string | null;
  createdAt: string;
  readBy: string[];
};

const NOTIFICATIONS_FILE = "notifications.json";

export async function listNotifications(limit = 50): Promise<Notification[]> {
  const list = await readJson<Notification[]>(NOTIFICATIONS_FILE, []);
  return list.slice(-limit).reverse();
}

export async function unreadCount(userId: string): Promise<number> {
  const list = await readJson<Notification[]>(NOTIFICATIONS_FILE, []);
  return list.filter((n) => !n.readBy.includes(userId)).length;
}

export async function markRead(ids: string[], userId: string): Promise<void> {
  await updateJson<Notification[]>(NOTIFICATIONS_FILE, [], (list) =>
    list.map((n) =>
      ids.includes(n.id) && !n.readBy.includes(userId)
        ? { ...n, readBy: [...n.readBy, userId] }
        : n,
    ),
  );
}

export async function markAllRead(userId: string): Promise<void> {
  await updateJson<Notification[]>(NOTIFICATIONS_FILE, [], (list) =>
    list.map((n) =>
      n.readBy.includes(userId) ? n : { ...n, readBy: [...n.readBy, userId] },
    ),
  );
}

export async function createNotification(input: {
  type: Notification["type"];
  title: string;
  body: string;
  orderNumber?: string | null;
}): Promise<Notification> {
  const notification: Notification = {
    id: newId(),
    type: input.type,
    title: input.title,
    body: input.body,
    orderNumber: input.orderNumber ?? null,
    createdAt: new Date().toISOString(),
    readBy: [],
  };
  await updateJson<Notification[]>(NOTIFICATIONS_FILE, [], (list) => {
    if (
      notification.orderNumber &&
      list.some(
        (n) => n.orderNumber === notification.orderNumber && n.type === notification.type,
      )
    ) {
      return list;
    }
    list.push(notification);
    return list.slice(-500);
  });
  return notification;
}

export async function newOrderRecipients(): Promise<
  { id: string; email: string; channels: { dashboard: boolean; email: boolean } }[]
> {
  const store = await readAdmin();
  return store.users
    .filter(
      (u) =>
        u.active &&
        u.permissions.includes("orders.view") &&
        (u.channels.dashboard || u.channels.email),
    )
    .map((u) => ({ id: u.id, email: u.email, channels: u.channels }));
}
