import { NextResponse } from "next/server";
import { getSessionUser, requirePermission } from "@/lib/server/session";
import {
  listNotifications,
  markAllRead,
  markRead,
  unreadCount,
} from "@/lib/server/notifications";
import { updateAdminStore } from "@/lib/server/admin";
import { processOrderEvents } from "@/lib/server/event-outbox";
import { processPendingEmails } from "@/lib/server/email";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;

  try {
    await processOrderEvents();
    await processPendingEmails();
  } catch (err) {
    console.error("Pending notification processing failed:", err);
  }

  const notifications = await listNotifications(30);
  return NextResponse.json({
    notifications: notifications.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      orderNumber: n.orderNumber,
      createdAt: n.createdAt,
      read: n.readBy.includes(auth.user.id),
    })),
    unread: await unreadCount(auth.user.id),
  });
}

export async function POST(request: Request) {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;

  let body: { ids?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    body = {};
  }

  if (body.ids === "all" || body.ids === undefined) {
    await markAllRead(auth.user.id);
  } else if (Array.isArray(body.ids) && body.ids.every((id) => typeof id === "string")) {
    await markRead(body.ids as string[], auth.user.id);
  } else {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  return NextResponse.json({ ok: true, unread: await unreadCount(auth.user.id) });
}

export async function PATCH(request: Request) {
  const auth = await getSessionUser();
  if (!auth) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  let body: { dashboard?: unknown; email?: unknown; push?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (
    (body.dashboard !== undefined && typeof body.dashboard !== "boolean") ||
    (body.email !== undefined && typeof body.email !== "boolean") ||
    (body.push !== undefined && typeof body.push !== "boolean")
  ) {
    return NextResponse.json({ error: "Invalid notification preferences." }, { status: 400 });
  }

  let channels: { dashboard: boolean; email: boolean; push: boolean } | null = null;
  await updateAdminStore((store) => {
    const user = store.users.find((u) => u.id === auth.user.id);
    if (!user || !user.active) return store;
    user.channels = {
      dashboard: (body.dashboard as boolean | undefined) ?? user.channels.dashboard,
      email: (body.email as boolean | undefined) ?? user.channels.email,
      push: (body.push as boolean | undefined) ?? user.channels.push,
    };
    channels = user.channels;
    return store;
  });

  if (!channels) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, channels });
}
