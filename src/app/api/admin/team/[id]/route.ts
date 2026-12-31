import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/server/session";
import {
  ALL_PERMISSIONS,
  isPermission,
  isRole,
  publicUser,
  updateAdminStore,
  verifyActivationKey,
  type AdminUser,
  type Permission,
  type Role,
} from "@/lib/server/admin";
import { appendAudit } from "@/lib/server/audit";
import { rateLimit } from "@/lib/server/rate-limit";
import { disablePushSubscriptionsForUser } from "@/lib/server/push";
import {
  validateTeamUserDeletion,
  validateTeamUserPatch,
} from "@/lib/server/team-policy";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const auth = await requirePermission("team.manage");
  if (auth instanceof NextResponse) return auth;

  if (await rateLimit(`admin-team:${auth.user.id}`, 20, 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 },
    );
  }

  const { id } = await params;
  let body: {
    active?: unknown;
    role?: unknown;
    permissions?: unknown;
    channels?: unknown;
    confirmKey?: unknown;
  };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (body.role !== undefined && (typeof body.role !== "string" || !isRole(body.role))) {
    return NextResponse.json({ error: "Invalid role." }, { status: 400 });
  }
  if (body.permissions !== undefined) {
    if (!Array.isArray(body.permissions) || body.permissions.some((p) => !isPermission(p))) {
      return NextResponse.json({ error: "Invalid permissions." }, { status: 400 });
    }
  }
  if (body.active !== undefined && typeof body.active !== "boolean") {
    return NextResponse.json({ error: "Invalid account state." }, { status: 400 });
  }
  if (body.channels !== undefined && (!body.channels || typeof body.channels !== "object" || Array.isArray(body.channels))) {
    return NextResponse.json({ error: "Invalid notification channels." }, { status: 400 });
  }

  const channels = body.channels as
    | { dashboard?: unknown; email?: unknown; push?: unknown }
    | undefined;
  if (
    channels &&
    ((channels.dashboard !== undefined && typeof channels.dashboard !== "boolean") ||
      (channels.email !== undefined && typeof channels.email !== "boolean") ||
      (channels.push !== undefined && typeof channels.push !== "boolean"))
  ) {
    return NextResponse.json({ error: "Invalid notification channels." }, { status: 400 });
  }

  const role = body.role as Role | undefined;
  const permissions =
    body.permissions === undefined
      ? undefined
      : ([...new Set(body.permissions)] as Permission[]);
  const active = body.active as boolean | undefined;
  const confirmKey = typeof body.confirmKey === "string" ? body.confirmKey : "";

  const outcome: {
    updatedUser?: AdminUser;
    deactivatedUserId?: string;
    failure: { status: number; error: string } | null;
  } = { failure: null };

  await updateAdminStore((store) => {
    const actor = store.users.find((u) => u.id === auth.user.id);
    if (!actor || !actor.active || !actor.permissions.includes("team.manage")) {
      outcome.failure = { status: 403, error: "You do not have permission to manage team members." };
      return store;
    }
    if (!verifyActivationKey(store, confirmKey)) {
      outcome.failure = {
        status: 403,
        error: "Re-authorisation failed: the activation key is incorrect.",
      };
      return store;
    }

    const target = store.users.find((u) => u.id === id);
    if (!target) {
      outcome.failure = { status: 404, error: "User not found." };
      return store;
    }

    const patch = { role, permissions, active };
    const policy = validateTeamUserPatch(publicUser(actor), target, patch, store.users);
    if (!policy.ok) {
      outcome.failure = policy;
      return store;
    }

    if (role !== undefined) target.role = role;
    if (permissions !== undefined) target.permissions = permissions;
    else if (role === "owner") target.permissions = [...ALL_PERMISSIONS];
    if (channels) {
      target.channels = {
        dashboard: (channels.dashboard as boolean | undefined) ?? target.channels.dashboard,
        email: (channels.email as boolean | undefined) ?? target.channels.email,
        push: (channels.push as boolean | undefined) ?? target.channels.push,
      };
    }
    if (active !== undefined) {
      target.active = active;
      if (!active) {
        for (const s of store.sessions.filter((s) => s.userId === target.id)) {
          s.revokedAt = new Date().toISOString();
        }
        outcome.deactivatedUserId = target.id;
      }
    }
    outcome.updatedUser = target;
    return store;
  });

  if (outcome.failure) {
    return NextResponse.json({ error: outcome.failure.error }, { status: outcome.failure.status });
  }
  const updatedUser = outcome.updatedUser;
  if (!updatedUser) {
    return NextResponse.json({ error: "Could not update the team member." }, { status: 500 });
  }
  if (outcome.deactivatedUserId) {
    await disablePushSubscriptionsForUser(outcome.deactivatedUserId);
  }

  try {
    await appendAudit({
      actor: auth.user,
      action: "team.user_updated",
      target: updatedUser.email,
      meta: {
        role: updatedUser.role,
        active: updatedUser.active,
        permissions: updatedUser.permissions,
      },
    });
  } catch (err) {
    console.error("Team member saved but audit append failed:", err);
  }

  return NextResponse.json({ ok: true, user: publicUser(updatedUser) });
}

export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requirePermission("team.manage");
  if (auth instanceof NextResponse) return auth;

  if (await rateLimit(`admin-team:${auth.user.id}`, 20, 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 },
    );
  }

  const { id } = await params;
  const outcome: {
    targetEmail: string | null;
    targetUserId?: string;
    failure: { status: number; error: string } | null;
  } = { targetEmail: null, failure: null };

  await updateAdminStore((store) => {
    const actor = store.users.find((u) => u.id === auth.user.id);
    if (!actor || !actor.active || !actor.permissions.includes("team.manage")) {
      outcome.failure = { status: 403, error: "You do not have permission to manage team members." };
      return store;
    }
    const target = store.users.find((u) => u.id === id);
    if (!target) {
      outcome.failure = { status: 404, error: "User not found." };
      return store;
    }

    const policy = validateTeamUserDeletion(publicUser(actor), target, store.users);
    if (!policy.ok) {
      outcome.failure = policy;
      return store;
    }

    target.active = false;
    for (const s of store.sessions.filter((s) => s.userId === target.id)) {
      s.revokedAt = new Date().toISOString();
    }
    outcome.    targetEmail = target.email;
    outcome.targetUserId = target.id;
    return store;
  });

  if (outcome.failure) {
    return NextResponse.json({ error: outcome.failure.error }, { status: outcome.failure.status });
  }
  const targetEmail = outcome.targetEmail;
  if (!targetEmail) {
    return NextResponse.json({ error: "Could not deactivate the team member." }, { status: 500 });
  }
  if (outcome.targetUserId) {
    await disablePushSubscriptionsForUser(outcome.targetUserId);
  }

  try {
    await appendAudit({
      actor: auth.user,
      action: "team.user_revoked",
      target: targetEmail,
      meta: {},
    });
  } catch (err) {
    console.error("Team member revoked but audit append failed:", err);
  }

  return NextResponse.json({ ok: true });
}
