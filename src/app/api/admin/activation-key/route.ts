import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/server/session";
import {
  disableActivationKey,
  publicUser,
  setActivationKey,
  updateAdminStore,
  verifyActivationKey,
} from "@/lib/server/admin";
import { appendAudit } from "@/lib/server/audit";
import { rateLimitDetailed } from "@/lib/server/rate-limit";
import { validateOwnerSecurityAction } from "@/lib/server/team-policy";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requirePermission("team.manage");
  if (auth instanceof NextResponse) return auth;

  const ownerPolicy = validateOwnerSecurityAction(auth.user);
  if (!ownerPolicy.ok) {
    return NextResponse.json({ error: ownerPolicy.error }, { status: ownerPolicy.status });
  }

  const limit = await rateLimitDetailed(`key-change:${auth.user.id}`, 5, 10 * 60_000, {
    failClosed: true,
  });
  if (limit.unavailable) {
    return NextResponse.json(
      { error: "Security service is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
  if (limit.limited) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes." },
      { status: 429 },
    );
  }

  let body: { mode?: unknown; newKey?: unknown; confirmKey?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const mode = typeof body.mode === "string" ? body.mode : "";
  const confirmKey = typeof body.confirmKey === "string" ? body.confirmKey : "";
  const newKey = typeof body.newKey === "string" ? body.newKey.trim() : "";

  if (mode !== "disable" && mode !== "rotate") {
    return NextResponse.json({ error: "Unknown mode." }, { status: 400 });
  }
  if (mode === "rotate" && (newKey.length < 8 || newKey.length > 200)) {
    return NextResponse.json(
      { error: "The new key must be 8–200 characters." },
      { status: 400 },
    );
  }

  const outcome: { failure: { status: number; error: string } | null } = { failure: null };
  await updateAdminStore((store) => {
    const actor = store.users.find((u) => u.id === auth.user.id);
    if (!actor || !actor.active) {
      outcome.failure = { status: 401, error: "Not authenticated." };
      return store;
    }
    const currentOwnerPolicy = validateOwnerSecurityAction(publicUser(actor));
    if (!currentOwnerPolicy.ok) {
      outcome.failure = currentOwnerPolicy;
      return store;
    }
    if (!verifyActivationKey(store, confirmKey)) {
      outcome.failure = { status: 403, error: "The current activation key is incorrect." };
      return store;
    }

    if (mode === "disable") disableActivationKey(store);
    else setActivationKey(store, newKey);
    return store;
  });

  if (outcome.failure) {
    return NextResponse.json({ error: outcome.failure.error }, { status: outcome.failure.status });
  }

  try {
    await appendAudit({
      actor: auth.user,
      action: mode === "disable" ? "key.disabled" : "key.rotated",
      target: null,
      meta: {},
    });
  } catch (err) {
    console.error("Activation key changed but audit append failed:", err);
  }

  return NextResponse.json({ ok: true, mode });
}
