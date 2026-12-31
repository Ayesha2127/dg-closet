import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/server/session";
import {
  isPermission,
  isRole,
  newId,
  permissionsFor,
  publicUser,
  readAdmin,
  updateAdminStore,
  verifyActivationKey,
  type AdminUser,
  type Permission,
} from "@/lib/server/admin";
import { appendAudit } from "@/lib/server/audit";
import { rateLimit } from "@/lib/server/rate-limit";
import { validateNewTeamMember } from "@/lib/server/team-policy";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requirePermission("team.manage");
  if (auth instanceof NextResponse) return auth;

  const store = await readAdmin();
  return NextResponse.json({
    users: store.users.map((u) => ({
      ...publicUser(u),
      createdAt: u.createdAt,
      sessions: store.sessions
        .filter((s) => s.userId === u.id)
        .map((s) => ({
          id: s.id,
          userAgent: s.userAgent,
          createdAt: s.createdAt,
          lastSeenAt: s.lastSeenAt,
          expiresAt: s.expiresAt,
          revokedAt: s.revokedAt,
        })),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requirePermission("team.manage");
  if (auth instanceof NextResponse) return auth;

  if (await rateLimit(`admin-team:${auth.user.id}`, 20, 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 },
    );
  }

  let body: {
    name?: unknown;
    email?: unknown;
    role?: unknown;
    permissions?: unknown;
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

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = typeof body.role === "string" ? body.role : "";
  const confirmKey = typeof body.confirmKey === "string" ? body.confirmKey : "";

  if (name.length < 2) {
    return NextResponse.json({ error: "Enter a valid name." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }
  if (!isRole(role)) {
    return NextResponse.json({ error: "Invalid role." }, { status: 400 });
  }

  let requestedPermissions: Permission[] = [];
  if (body.permissions !== undefined) {
    if (!Array.isArray(body.permissions) || body.permissions.some((p) => !isPermission(p))) {
      return NextResponse.json({ error: "Invalid permissions." }, { status: 400 });
    }
    requestedPermissions = [...new Set(body.permissions)] as Permission[];
  }
  const permissions =
    requestedPermissions.length > 0 ? requestedPermissions : permissionsFor(role);

  const outcome: {
    createdUser?: AdminUser;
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
    const policy = validateNewTeamMember(publicUser(actor), role, permissions);
    if (!policy.ok) {
      outcome.failure = policy;
      return store;
    }
    if (store.users.some((u) => u.email === email)) {
      outcome.failure = { status: 409, error: "A user with this email already exists." };
      return store;
    }

    const user: AdminUser = {
      id: newId(),
      name,
      email,
      role,
      permissions,
      active: true,
      channels: { dashboard: true, email: true, push: false },
      createdAt: new Date().toISOString(),
      createdBy: actor.id,
    };
    store.users.push(user);
    outcome.createdUser = user;
    return store;
  });

  if (outcome.failure) {
    return NextResponse.json({ error: outcome.failure.error }, { status: outcome.failure.status });
  }
  const createdUser = outcome.createdUser;
  if (!createdUser) {
    return NextResponse.json({ error: "Could not create the team member." }, { status: 500 });
  }

  try {
    await appendAudit({
      actor: auth.user,
      action: "team.user_added",
      target: createdUser.email,
      meta: { role: createdUser.role, permissions: createdUser.permissions },
    });
  } catch (err) {
    console.error("Team member saved but audit append failed:", err);
  }

  return NextResponse.json({ ok: true, user: publicUser(createdUser) });
}
