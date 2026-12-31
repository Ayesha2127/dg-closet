import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/server/session";
import {
  addSubscription,
  ensureVapidKeys,
  removeSubscription,
  subscriptionCount,
} from "@/lib/server/push";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;

  const keys = await ensureVapidKeys();
  return NextResponse.json({
    publicKey: keys.publicKey,
    subscriptions: await subscriptionCount(auth.user.id, auth.sessionId),
  });
}

export async function POST(request: Request) {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;

  let body: { endpoint?: unknown; keys?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const keys = body.keys as { p256dh?: unknown; auth?: unknown } | undefined;
  const ok = await addSubscription(
    {
      endpoint: typeof body.endpoint === "string" ? body.endpoint : undefined,
      keys:
        keys && typeof keys.p256dh === "string" && typeof keys.auth === "string"
          ? { p256dh: keys.p256dh, auth: keys.auth }
          : undefined,
    },
    { userId: auth.user.id, sessionId: auth.sessionId },
  );
  if (!ok) {
    return NextResponse.json({ error: "Invalid subscription payload." }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;

  let body: { endpoint?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof body.endpoint !== "string" || !body.endpoint) {
    return NextResponse.json({ error: "Missing endpoint." }, { status: 400 });
  }
  const removed = await removeSubscription(body.endpoint, {
    userId: auth.user.id,
    sessionId: auth.sessionId,
  });
  if (!removed) {
    return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
