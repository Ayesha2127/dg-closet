import { NextResponse } from "next/server";
import { getSessionUser, revokeSessionForActor } from "@/lib/server/session";
import { appendAudit } from "@/lib/server/audit";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const auth = await getSessionUser();
  if (!auth) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const result = await revokeSessionForActor(id, auth);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  try {
    await appendAudit({
      actor: auth.user,
      action: "session.revoked",
      target: id,
      meta: { own: result.own },
    });
  } catch (err) {
    console.error("Session revoked but audit append failed:", err);
  }

  return NextResponse.json({ ok: true });
}
