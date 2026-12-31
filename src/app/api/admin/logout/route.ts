import { NextResponse } from "next/server";
import { destroySession, getSessionUser } from "@/lib/server/session";
import { appendAudit } from "@/lib/server/audit";

export const runtime = "nodejs";

export async function POST() {
  const auth = await getSessionUser();
  await destroySession();
  if (auth) {
    await appendAudit({
      actor: auth.user,
      action: "auth.logout",
      target: auth.user.email,
      meta: {},
    });
  }
  return NextResponse.json({ ok: true });
}
