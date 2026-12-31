import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/server/admin";
import { findOrder } from "@/lib/orders";
import { formatPrice } from "@/data/products";
import { zoneForCity, zoneLabel } from "@/config/delivery";
import OrderActions from "@/components/admin/OrderActions";

export const dynamic = "force-dynamic";

const LABELS: Record<string, string> = {
  payment_pending_verification: "Payment pending verification",
  payment_rejected: "Payment rejected",
  payment_verified: "Payment verified",
  confirmed: "Confirmed",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const auth = await getSessionUser();
  if (!auth) redirect("/admin");
  if (!hasPermission(auth.user, "orders.view")) redirect("/admin");

  const { orderNumber } = await params;
  const order = await findOrder(orderNumber);
  if (!order) notFound();

  const canVerify = hasPermission(auth.user, "payment.verify");
  const canUpdate = hasPermission(auth.user, "orders.update");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/orders" className="text-xs uppercase tracking-[0.2em] text-mauve-deep hover:underline">
            ← All orders
          </Link>
          <h1 className="mt-2 font-mono text-2xl text-ink sm:text-3xl">
            {order.orderNumber}
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Placed {new Date(order.createdAt).toLocaleString("en-GB")}
          </p>
        </div>
        <span className="rounded-full bg-ink px-4 py-1.5 text-xs uppercase tracking-[0.15em] text-white">
          {LABELS[order.status] ?? order.status}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-sm border border-ink/10 bg-white p-5">
            <h2 className="font-serif text-xl text-ink">Items</h2>
            <ul className="mt-4 divide-y divide-ink/10">
              {order.items.map((item, i) => (
                <li key={`${item.slug}-${i}`} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div>
                    <Link href={`/products/${item.slug}`} className="font-medium text-ink hover:text-mauve-deep">
                      {item.name}
                    </Link>
                    <p className="text-xs text-taupe">
                      {item.size} · {item.color || "—"} · ×{item.qty}
                    </p>
                    {item.customRequest && (
                      <p className="mt-1 rounded-sm border border-mauve/50 bg-rose/40 px-2 py-1 text-xs leading-relaxed text-mauve-deep">
                        Custom colour request: {item.customRequest}
                      </p>
                    )}
                  </div>
                  <span className="text-ink-soft">
                    {formatPrice(item.unitPrice * item.qty)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd>{formatPrice(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">
                  Delivery
                  <span className="block text-xs text-taupe">
                    {zoneLabel(zoneForCity(order.customer.city))} ·{" "}
                    {order.customer.city}
                  </span>
                </dt>
                <dd className="text-taupe">
                  {order.deliveryCharge === null
                    ? "—"
                    : formatPrice(order.deliveryCharge)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-ink/10 pt-2">
                <dt className="font-medium text-ink">Total</dt>
                <dd className="font-medium text-ink">{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-sm border border-ink/10 bg-white p-5">
            <h2 className="font-serif text-xl text-ink">Payment proof</h2>
            <p className="mt-1 text-xs text-taupe">
              Private view — requires payment verification permission. Never
              exposed through public URLs.
            </p>
            {order.payment.proofFile ? (
              canVerify ? (
                // eslint-disable-next-line @next/next/no-img-element -- private API route; next/image cannot optimize it
                <img
                  src={`/api/admin/orders/${order.orderNumber}/proof`}
                  alt={`Payment proof for ${order.orderNumber}`}
                  className="mt-4 max-h-[480px] w-auto rounded-sm border border-ink/10"
                />
              ) : (
                <p className="mt-4 rounded-sm border border-ink/10 bg-ivory-deep/60 p-4 text-sm text-ink-soft">
                  You do not have permission to view payment proofs.
                </p>
              )
            ) : (
              <p className="mt-4 text-sm text-taupe">No proof uploaded.</p>
            )}
            <p className="mt-3 text-xs text-taupe">
              Method: {order.payment.method} · status: {order.payment.status}
            </p>
          </section>

          <section className="rounded-sm border border-ink/10 bg-white p-5">
            <h2 className="font-serif text-xl text-ink">Status history</h2>
            <ol className="mt-4 space-y-3 border-l border-mauve/60 pl-5">
              {order.statusHistory.map((event, i) => (
                <li key={`${event.status}-${i}`} className="relative">
                  <span aria-hidden="true" className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-mauve-deep" />
                  <p className="text-sm font-medium text-ink">
                    {LABELS[event.status] ?? event.status}
                  </p>
                  <p className="text-xs text-taupe">
                    {new Date(event.at).toLocaleString("en-GB")}
                    {event.note ? ` · ${event.note}` : ""}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-sm border border-ink/10 bg-white p-5">
            <h2 className="font-serif text-xl text-ink">Internal notes</h2>
            <p className="mt-1 text-xs text-taupe">
              Admin-only commentary — never shown to customers.
            </p>
            {(order.internalNotes ?? []).length === 0 ? (
              <p className="mt-3 text-sm text-taupe">No internal notes yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {(order.internalNotes ?? []).map((n, i) => (
                  <li
                    key={`${n.at}-${i}`}
                    className="rounded-sm border border-ink/10 bg-ivory-deep/60 p-3"
                  >
                    <p className="text-sm text-ink">{n.text}</p>
                    <p className="mt-1 text-xs text-taupe">
                      {new Date(n.at).toLocaleString("en-GB")} — {n.by}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-sm border border-ink/10 bg-white p-5">
            <h2 className="font-serif text-xl text-ink">Customer</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-[0.15em] text-taupe">Name</dt>
                <dd className="text-ink">{order.customer.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.15em] text-taupe">Email</dt>
                <dd className="break-all text-ink">{order.customer.email}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.15em] text-taupe">Phone</dt>
                <dd className="text-ink">{order.customer.phone}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.15em] text-taupe">Address</dt>
                <dd className="text-ink">{order.customer.address}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.15em] text-taupe">
                  Delivery city
                </dt>
                <dd className="text-ink">
                  {order.customer.city}
                  <span className="ml-2 text-xs text-taupe">
                    ({zoneLabel(zoneForCity(order.customer.city))})
                  </span>
                </dd>
              </div>
              {order.customer.instructions && (
                <div>
                  <dt className="text-xs uppercase tracking-[0.15em] text-taupe">Instructions</dt>
                  <dd className="text-ink">{order.customer.instructions}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="rounded-sm border border-ink/10 bg-white p-5">
            <h2 className="font-serif text-xl text-ink">Shipping</h2>
            {order.courier.name ? (
              <dl className="mt-3 space-y-2 text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-[0.15em] text-taupe">Courier</dt>
                  <dd className="text-ink">{order.courier.name}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.15em] text-taupe">Tracking</dt>
                  <dd className="text-ink">{order.courier.trackingNumber}</dd>
                </div>
                {order.courier.trackingUrl && (
                  <div>
                    <dt className="text-xs uppercase tracking-[0.15em] text-taupe">URL</dt>
                    <dd className="break-all text-mauve-deep">{order.courier.trackingUrl}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="mt-3 text-sm text-taupe">Not dispatched yet.</p>
            )}
          </section>

          <OrderActions
            orderNumber={order.orderNumber}
            status={order.status}
            canVerify={canVerify}
            canUpdate={canUpdate}
            courier={order.courier}
          />
        </div>
      </div>
    </div>
  );
}
