import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/server/session";
import { listAudit } from "@/lib/server/audit";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requirePermission("audit.view");
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json({ entries: await listAudit(300) });
}
