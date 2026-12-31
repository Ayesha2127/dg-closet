import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/server/session";
import { readOrders } from "@/lib/orders";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q")?.trim().toLowerCase();

  let orders = await readOrders();
  if (status) orders = orders.filter((o) => o.status === status);
  if (q) {
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.email.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q),
    );
  }

  return NextResponse.json({
    orders: orders
      .slice()
      .reverse()
      .map((o) => ({
        orderNumber: o.orderNumber,
        createdAt: o.createdAt,
        customerName: o.customer.fullName,
        city: o.customer.city,
        total: o.total,
        status: o.status,
        paymentStatus: o.payment.status,
        itemCount: o.items.reduce((n, i) => n + i.qty, 0),
      })),
  });
}
