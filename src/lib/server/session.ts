import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  hashToken,
  newId,
  readAdmin,
  sessionExpiry,
  SESSION_TTL_SECONDS,
  updateAdminStore,
  hasPermission,
  type AdminSession,
  type AdminStore,
  type AdminUser,
  type Permission,
  type PublicAdminUser,
  publicUser,
} from "./admin";
import { validateSessionRevocation } from "./team-policy";
import { disablePushSubscriptionsForSession } from "./push";

export const SESSION_COOKIE = "dg_admin_session";

export type AuthContext = {
  user: PublicAdminUser;
  sessionId: string;
};

export type SessionRevocationResult =
  | { ok: true; own: boolean; sessionId: string; userId: string }
  | { ok: false; status: number; error: string };

type FoundSession = {
  session: AdminSession;
  user: AdminUser;
};

function findValidSession(store: AdminStore, token: string): FoundSession | null {
  const tokenHash = hashToken(token);
  const session = store.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session || session.revokedAt) return null;
  if (new Date(session.expiresAt).getTime() < Date.now()) return null;
  const user = store.users.find((u) => u.id === session.userId);
  if (!user || !user.active) return null;
  return { session, user };
}

export async function createSession(
  userId: string,
  userAgent: string,
): Promise<boolean> {
  const token = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  let created = false;

  await updateAdminStore((store) => {
    const user = store.users.find((u) => u.id === userId);
    if (!user || !user.active) return store;
    store.sessions = store.sessions.filter(
      (s) =>
        s.revokedAt === null &&
        new Date(s.expiresAt).getTime() > Date.now() - 30 * 864e5,
    );
    store.sessions.push({
      id: newId(),
      tokenHash: hashToken(token),
      userId,
      userAgent: userAgent.slice(0, 240),
      createdAt: now,
      lastSeenAt: now,
      expiresAt: sessionExpiry(),
      revokedAt: null,
    });
    created = true;
    return store;
  });

  if (!created) return false;

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return true;
}

export async function getSessionUser(): Promise<AuthContext | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const initialStore = await readAdmin();
  const initial = findValidSession(initialStore, token);
  if (!initial) return null;

  if (Date.now() - new Date(initial.session.lastSeenAt).getTime() > 5 * 60_000) {
    let refreshed: AuthContext | null = null;
    await updateAdminStore((store) => {
      const found = findValidSession(store, token);
      if (!found) return store;
      found.session.lastSeenAt = new Date().toISOString();
      found.session.expiresAt = sessionExpiry(found.session.createdAt);
      refreshed = { user: publicUser(found.user), sessionId: found.session.id };
      return store;
    });
    return refreshed;
  }

  return { user: publicUser(initial.user), sessionId: initial.session.id };
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const tokenHash = hashToken(token);
    let sessionId: string | null = null;
    await updateAdminStore((store) => {
      const session = store.sessions.find((s) => s.tokenHash === tokenHash);
      if (session && !session.revokedAt) {
        session.revokedAt = new Date().toISOString();
        sessionId = session.id;
      }
      return store;
    });
    if (sessionId) await disablePushSubscriptionsForSession(sessionId);
  }
  jar.delete(SESSION_COOKIE);
}

export async function revokeSessionById(sessionId: string): Promise<boolean> {
  let revoked = false;
  await updateAdminStore((store) => {
    const session = store.sessions.find((s) => s.id === sessionId);
    if (!session || session.revokedAt) return store;
    session.revokedAt = new Date().toISOString();
    revoked = true;
    return store;
  });
  if (revoked) await disablePushSubscriptionsForSession(sessionId);
  return revoked;
}

export async function revokeSessionForActor(
  sessionId: string,
  actor: AuthContext,
): Promise<SessionRevocationResult> {
  let result: SessionRevocationResult = {
    ok: false,
    status: 404,
    error: "Session not found.",
  };

  await updateAdminStore((store) => {
    const currentActor = store.users.find((u) => u.id === actor.user.id);
    if (!currentActor || !currentActor.active) {
      result = { ok: false, status: 401, error: "Not authenticated." };
      return store;
    }

    const session = store.sessions.find((s) => s.id === sessionId);
    if (!session || session.revokedAt) return store;

    const targetUser = store.users.find((u) => u.id === session.userId);
    const policy = validateSessionRevocation(
      publicUser(currentActor),
      actor.sessionId,
      session,
      targetUser,
    );
    if (!policy.ok) {
      result = policy;
      return store;
    }

    session.revokedAt = new Date().toISOString();
    result = {
      ok: true,
      own: session.id === actor.sessionId,
      sessionId: session.id,
      userId: session.userId,
    };
    return store;
  });

  if (result.ok) await disablePushSubscriptionsForSession(sessionId);
  return result;
}

export async function requirePermission(
  permission: Permission,
): Promise<AuthContext | NextResponse> {
  const auth = await getSessionUser();
  if (!auth) {
    return NextResponse.json(
      { error: "Not authenticated. Activate this device first." },
      { status: 401 },
    );
  }
  if (!hasPermission(auth.user, permission)) {
    return NextResponse.json(
      { error: "You do not have permission to perform this action." },
      { status: 403 },
    );
  }
  return auth;
}
