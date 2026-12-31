import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/server/session";
import { readOrders, type OrderRecord } from "@/lib/orders";
import { unreadCount } from "@/lib/server/notifications";
import { emailMode } from "@/lib/server/email";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;

  const orders = await readOrders();
  const byStatus = (status: OrderRecord["status"]) =>
    orders.filter((o) => o.status === status).length;

  const paidTotal = orders
    .filter((o) => o.payment.status === "verified")
    .reduce((sum, o) => sum + o.total, 0);

  return NextResponse.json({
    metrics: {
      totalOrders: orders.length,
      pendingVerification: byStatus("payment_pending_verification"),
      paymentRejected: byStatus("payment_rejected"),
      awaitingFulfillment:
        byStatus("payment_verified") + byStatus("confirmed"),
      dispatched: byStatus("dispatched"),
      delivered: byStatus("delivered"),
      verifiedRevenue: paidTotal,
      unreadNotifications: await unreadCount(auth.user.id),
      emailMode: emailMode(),
    },
    recentOrders: orders
      .slice()
      .reverse()
      .slice(0, 6)
      .map((o) => ({
        orderNumber: o.orderNumber,
        createdAt: o.createdAt,
        total: o.total,
        status: o.status,
        itemCount: o.items.length,
      })),
  });
}
