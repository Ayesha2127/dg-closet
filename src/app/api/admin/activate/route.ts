import { NextResponse } from "next/server";
import {
  newId,
  permissionsFor,
  publicUser,
  setActivationKey,
  updateAdminStore,
  verifyActivationKey,
  type AdminUser,
} from "@/lib/server/admin";
import { createSession } from "@/lib/server/session";
import { appendAudit } from "@/lib/server/audit";
import { rateLimitDetailed } from "@/lib/server/rate-limit";
import { getClientRateLimitKey, getTrustedClientIp } from "@/lib/server/client-ip";

export const runtime = "nodejs";

const failures = new Map<string, number[]>();
const LOCKOUT_THRESHOLD = 15;
const LOCKOUT_WINDOW_MS = 15 * 60_000;

function lockoutCheck(key: string): boolean {
  const now = Date.now();
  const hits = (failures.get(key) ?? []).filter((t) => now - t < LOCKOUT_WINDOW_MS);
  failures.set(key, hits);
  return hits.length >= LOCKOUT_THRESHOLD;
}

function recordFailure(key: string) {
  const hits = failures.get(key) ?? [];
  hits.push(Date.now());
  failures.set(key, hits);
}

export async function POST(request: Request) {
  const requestKey = getClientRateLimitKey(request, "activate");
  const trustedIp = getTrustedClientIp(request);

  const globalLimit = await rateLimitDetailed("activate:global", 30, 15 * 60_000, {
    failClosed: true,
  });
  if (globalLimit.unavailable) {
    return NextResponse.json(
      { error: "Security service is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
  const clientLimit = await rateLimitDetailed(requestKey, 5, 10 * 60_000, {
    failClosed: true,
  });
  if (clientLimit.unavailable) {
    return NextResponse.json(
      { error: "Security service is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
  if (lockoutCheck(requestKey) || globalLimit.limited || clientLimit.limited) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes." },
      { status: 429 },
    );
  }

  let body: { key?: unknown; name?: unknown; email?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const key = typeof body.key === "string" ? body.key.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!key || key.length > 200) {
    return NextResponse.json({ error: "Enter the admin access key." }, { status: 400 });
  }
  if (name.length < 2) {
    return NextResponse.json({ error: "Enter your full name." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const emailLimit = await rateLimitDetailed(`activate:email:${email}`, 5, 10 * 60_000, {
    failClosed: true,
  });
  if (emailLimit.unavailable) {
    return NextResponse.json(
      { error: "Security service is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
  if (emailLimit.limited) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes." },
      { status: 429 },
    );
  }

  const outcome: {
    activatedUser: AdminUser | null;
    bootstrapped: boolean;
    failure: { status: number; error: string; invalidKey?: boolean } | null;
  } = { activatedUser: null, bootstrapped: false, failure: null };

  await updateAdminStore((store) => {
    if (store.activationKey.state === "disabled") {
      outcome.failure = {
        status: 403,
        error: "Device activation has been disabled by the Owner.",
      };
      return store;
    }

    if (store.activationKey.state === "uninitialized") {
      if (store.users.length === 0 && process.env.ADMIN_ACTIVATION_KEY) {
        setActivationKey(store, process.env.ADMIN_ACTIVATION_KEY);
      } else {
        outcome.failure = { status: 403, error: "Device activation is not configured." };
        return store;
      }
    }

    if (!verifyActivationKey(store, key)) {
      outcome.failure = { status: 403, error: "That activation key is not valid.", invalidKey: true };
      return store;
    }

    let user = store.users.find((u) => u.email === email);
    if (user && !user.active) {
      outcome.failure = { status: 403, error: "This account has been deactivated by the owner." };
      return store;
    }

    if (!user) {
      if (store.users.length > 0) {
        outcome.failure = {
          status: 403,
          error:
            "This email is not authorised yet. Ask the owner to add you under Settings → Team & Access.",
        };
        return store;
      }
      user = {
        id: newId(),
        name,
        email,
        role: "owner",
        permissions: permissionsFor("owner"),
        active: true,
        channels: { dashboard: true, email: true, push: false },
        createdAt: new Date().toISOString(),
        createdBy: null,
      };
      store.users.push(user);
      outcome.bootstrapped = true;
    } else if (name && user.name !== name && user.role !== "owner") {
      user.name = name;
    }

    outcome.activatedUser = user;
    return store;
  });

  if (outcome.failure) {
    if (outcome.failure.invalidKey) {
      recordFailure(requestKey);
      try {
        await appendAudit({
          actor: null,
          action: "auth.activate_failed",
          target: email,
          meta: { network: trustedIp ?? "untrusted" },
        });
      } catch (err) {
        console.error("Activation failure audit failed:", err);
      }
    }
    return NextResponse.json({ error: outcome.failure.error }, { status: outcome.failure.status });
  }

  const activatedUser = outcome.activatedUser;
  if (!activatedUser) {
    return NextResponse.json({ error: "Could not activate this device." }, { status: 500 });
  }

  const sessionCreated = await createSession(
    activatedUser.id,
    request.headers.get("user-agent") ?? "",
  );
  if (!sessionCreated) {
    return NextResponse.json({ error: "This account is not available." }, { status: 403 });
  }

  try {
    await appendAudit({
      actor: publicUser(activatedUser),
      action: outcome.bootstrapped ? "auth.bootstrap_owner" : "auth.device_activated",
      target: activatedUser.email,
      meta: { network: trustedIp ?? "untrusted" },
    });
  } catch (err) {
    console.error("Device activated but audit append failed:", err);
  }

  return NextResponse.json({ ok: true, user: publicUser(activatedUser) });
}
