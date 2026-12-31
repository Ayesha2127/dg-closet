import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/server/admin";
import { readOrders } from "@/lib/orders";
import { formatPrice } from "@/data/products";

export const dynamic = "force-dynamic";

const STATUS_OPTIONS = [
  "",
  "payment_pending_verification",
  "payment_verified",
  "payment_rejected",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
];

const LABELS: Record<string, string> = {
  "": "All statuses",
  payment_pending_verification: "Pending verification",
  payment_verified: "Payment verified",
  payment_rejected: "Payment rejected",
  confirmed: "Confirmed",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const auth = await getSessionUser();
  if (!auth) redirect("/admin");
  if (!hasPermission(auth.user, "orders.view")) redirect("/admin");

  const { status, q } = await searchParams;
  let orders = await readOrders();
  if (status) orders = orders.filter((o) => o.status === status);
  const query = q?.trim().toLowerCase();
  if (query) {
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(query) ||
        o.customer.fullName.toLowerCase().includes(query) ||
        o.customer.email.toLowerCase().includes(query) ||
        o.customer.city.toLowerCase().includes(query),
    );
  }
  orders = orders.slice().reverse();

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Fulfilment</p>
        <h1 className="mt-3 font-serif text-3xl text-ink sm:text-4xl">Orders</h1>
      </div>

      <form
        method="get"
        className="flex flex-wrap items-end gap-3 border-y border-ink/10 py-4"
      >
        <div>
          <label htmlFor="status" className="mb-1.5 block text-xs uppercase tracking-[0.18em] text-taupe">
            Status
          </label>
          <select id="status" name="status" defaultValue={status ?? ""} className="input-field w-auto">
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="q" className="mb-1.5 block text-xs uppercase tracking-[0.18em] text-taupe">
            Search
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Order #, name, email, city"
            className="input-field w-64"
          />
        </div>
        <button type="submit" className="btn-primary">Filter</button>
      </form>

      <p className="text-xs uppercase tracking-[0.2em] text-taupe" aria-live="polite">
        {orders.length} {orders.length === 1 ? "order" : "orders"}
      </p>

      {orders.length === 0 ? (
        <div className="rounded-sm border border-dashed border-mauve/60 bg-rose/40 px-6 py-12 text-center">
          <p className="font-serif text-xl text-ink">No orders match</p>
          <p className="mt-1.5 text-sm text-ink-soft">Adjust the filters and try again.</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-sm border border-ink/10 bg-white md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-xs uppercase tracking-[0.15em] text-taupe">
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {orders.map((o) => (
                  <tr key={o.orderNumber} className="transition-colors hover:bg-rose/30">
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${o.orderNumber}`} className="font-mono text-ink hover:text-mauve-deep">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {new Date(o.createdAt).toLocaleDateString("en-GB")}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {o.customer.fullName}
                      <span className="block text-xs text-taupe">{o.customer.city}</span>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {o.items.reduce((n, i) => n + i.qty, 0)}
                    </td>
                    <td className="px-4 py-3 text-ink">{formatPrice(o.total)}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-ivory-deep px-3 py-1 text-[11px] uppercase tracking-[0.1em] text-ink-soft">
                        {LABELS[o.status] ?? o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {orders.map((o) => (
              <li key={o.orderNumber}>
                <Link
                  href={`/admin/orders/${o.orderNumber}`}
                  className="block rounded-sm border border-ink/10 bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm text-ink">{o.orderNumber}</span>
                    <span className="text-sm font-medium text-ink">{formatPrice(o.total)}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-ink-soft">
                    {o.customer.fullName} · {o.customer.city}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.12em] text-taupe">
                    {LABELS[o.status] ?? o.status} ·{" "}
                    {new Date(o.createdAt).toLocaleDateString("en-GB")}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
