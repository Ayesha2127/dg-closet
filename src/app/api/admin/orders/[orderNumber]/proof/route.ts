import fs from "fs/promises";
import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/server/session";
import { findOrder, safeProofPath } from "@/lib/orders";
import { appendAudit } from "@/lib/server/audit";

export const runtime = "nodejs";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

/** Private payment-proof viewer — session + payment.verify required. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orderNumber: string }> },
) {
  const auth = await requirePermission("payment.verify");
  if (auth instanceof NextResponse) return auth;

  const { orderNumber } = await params;
  const order = await findOrder(orderNumber);
  if (!order?.payment.proofFile) {
    return NextResponse.json({ error: "No proof on file." }, { status: 404 });
  }

  // Proof files live outside /public — never directly accessible. The stored
  // filename is sanitised and must resolve inside the private proofs directory.
  const filePath = safeProofPath(order.payment.proofFile);
  if (!filePath) {
    return NextResponse.json({ error: "Proof file missing." }, { status: 404 });
  }
  try {
    const bytes = await fs.readFile(filePath);
    const fileName = order.payment.proofFile;
    const ext = fileName.slice(fileName.lastIndexOf(".")).toLowerCase();
    try {
      await appendAudit({
        actor: auth.user,
        action: "payment_proof.viewed",
        target: order.orderNumber,
        meta: {},
      });
    } catch (err) {
      console.error("Proof access audit failed:", err);
    }
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": MIME[ext] ?? "application/octet-stream",
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return NextResponse.json({ error: "Proof file missing." }, { status: 404 });
  }
}
