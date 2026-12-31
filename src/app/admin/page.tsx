import Link from "next/link";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/server/admin";
import ActivateForm from "@/components/admin/ActivateForm";
import { readOrders } from "@/lib/orders";
import { unreadCount } from "@/lib/server/notifications";
import { emailMode } from "@/lib/server/email";
import { formatPrice } from "@/data/products";

const statusLabels: Record<string, string> = {
  payment_pending_verification: "Pending verification",
  payment_rejected: "Payment rejected",
  payment_verified: "Payment verified",
  confirmed: "Confirmed",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const auth = await getSessionUser();
  if (!auth) return <ActivateForm />;
  if (!hasPermission(auth.user, "orders.view")) {
    return (
      <div className="rounded-sm border border-ink/10 bg-white p-6">
        <p className="font-serif text-2xl text-ink">No dashboard access</p>
        <p className="mt-2 text-sm text-ink-soft">
          Your account does not have permission to view the overview. Ask the
          owner to adjust your permissions under Team &amp; Access.
        </p>
      </div>
    );
  }

  const orders = await readOrders();
  const count = (s: string) => orders.filter((o) => o.status === s).length;
  const verifiedRevenue = orders
    .filter((o) => o.payment.status === "verified")
    .reduce((sum, o) => sum + o.total, 0);
  const deliveryCharges = orders
    .filter((o) => o.payment.status === "verified")
    .reduce((sum, o) => sum + (o.deliveryCharge ?? 0), 0);

  const metrics = [
    { label: "Total orders", value: String(orders.length) },
    {
      label: "Awaiting verification",
      value: String(count("payment_pending_verification")),
      accent: count("payment_pending_verification") > 0,
    },
    { label: "To fulfil", value: String(count("payment_verified") + count("confirmed")) },
    { label: "Dispatched", value: String(count("dispatched")) },
    { label: "Delivered", value: String(count("delivered")) },
    { label: "Verified revenue", value: formatPrice(verifiedRevenue) },
    { label: "Delivery charges (verified)", value: formatPrice(deliveryCharges) },
    { label: "Unread notifications", value: String(await unreadCount(auth.user.id)) },
    {
      label: "Email mode",
      value: emailMode() === "live" ? "Live" : "Development",
    },
  ];

  const recent = orders.slice(-6).reverse();

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Welcome back, {auth.user.name.split(" ")[0]}</p>
        <h1 className="mt-3 font-serif text-3xl text-ink sm:text-4xl">Overview</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-sm border border-ink/10 bg-white p-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-taupe">
              {m.label}
            </p>
            <p
              className={`mt-2 font-serif text-2xl ${
                m.accent ? "text-mauve-deep" : "text-ink"
              }`}
            >
              {m.value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-sm border border-ink/10 bg-white">
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <h2 className="font-serif text-xl text-ink">Recent orders</h2>
          <Link href="/admin/orders" className="text-xs uppercase tracking-[0.18em] text-mauve-deep hover:underline">
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="px-5 py-8 text-sm text-taupe">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {recent.map((o) => (
              <li key={o.orderNumber}>
                <Link
                  href={`/admin/orders/${o.orderNumber}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 transition-colors hover:bg-rose/30"
                >
                  <span className="font-mono text-sm text-ink">{o.orderNumber}</span>
                  <span className="text-sm text-ink-soft">
                    {o.items.reduce((n, i) => n + i.qty, 0)} items
                  </span>
                  <span className="text-sm text-ink">{formatPrice(o.total)}</span>
                  <span className="rounded-full bg-ivory-deep px-3 py-1 text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                    {statusLabels[o.status] ?? o.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
