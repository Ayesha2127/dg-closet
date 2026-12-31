"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "@/data/products";

type TrackedOrder = {
  orderNumber: string;
  createdAt: string;
  status: string;
  statusHistory: { status: string; at: string; note?: string }[];
  items: { name: string; size: string; color: string; qty: number; unitPrice: number }[];
  subtotal: number;
  deliveryCharge: number | null;
  total: number;
  payment: { method: string; status: string };
  courier: { name: string | null; trackingNumber: string | null; trackingUrl: string | null };
  city: string;
};

const statusLabels: Record<string, string> = {
  payment_pending_verification: "Payment pending verification",
  payment_rejected: "Payment rejected — action required",
  payment_verified: "Payment verified",
  confirmed: "Order confirmed",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function TrackView() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("order");
    if (requested) setOrderNumber(requested.toUpperCase());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setOrder(null);
    setLoading(true);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Lookup failed. Please try again.");
        return;
      }
      setOrder(data.order as TrackedOrder);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit} noValidate className="max-w-xl">
        <div>
          <label htmlFor="orderNumber" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
            Order number <span className="text-mauve-deep">*</span>
          </label>
          <input
            id="orderNumber"
            className="input-field font-mono"
            placeholder="DG-20261212-1234"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            aria-required="true"
            aria-invalid={!!error}
            aria-describedby={error ? "track-error" : undefined}
          />
        </div>
        <div className="mt-5">
          <label htmlFor="trackEmail" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
            Email used for the order <span className="text-mauve-deep">*</span>
          </label>
          <input
            id="trackEmail"
            type="email"
            className="input-field"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-required="true"
            aria-invalid={!!error}
            aria-describedby={error ? "track-error" : undefined}
          />
        </div>

        <p className="mt-4 text-xs leading-relaxed text-taupe">
          For your privacy, your order number alone is not enough — use the
          email address you checked out with.
        </p>

        <button type="submit" disabled={loading} className="btn-primary mt-6 disabled:opacity-50">
          {loading ? (
            <span className="inline-flex items-center justify-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="animate-spin" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.3" />
                <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              Looking up…
            </span>
          ) : (
            "Track my order"
          )}
        </button>

        {error && (
          <p id="track-error" aria-live="assertive" className="mt-4 text-sm text-[#a4433f]">
            {error}
          </p>
        )}
      </form>

      {order && (
        <div className="mt-12 max-w-2xl animate-reveal rounded-sm border-2 border-mauve-deep bg-ivory-deep/60 p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-ink/10 pb-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-taupe">Order number</p>
              <p className="mt-1 font-mono text-lg text-ink">{order.orderNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-[0.2em] text-taupe">Placed on</p>
              <p className="mt-1 text-sm text-ink">
                {new Date(order.createdAt).toLocaleDateString("en-GB")}
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm text-ink-soft">
            Current status:{" "}
            <strong className="font-medium text-mauve-deep">
              {statusLabels[order.status] ?? order.status}
            </strong>
          </p>

          <ol className="mt-5 space-y-4 border-l border-mauve/60 pl-5">
            {order.statusHistory.map((event, i) => (
              <li key={`${event.status}-${i}`} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-mauve-deep"
                />
                <p className="text-sm font-medium text-ink">
                  {statusLabels[event.status] ?? event.status}
                </p>
                <p className="text-xs text-taupe">
                  {new Date(event.at).toLocaleString("en-GB")}
                  {event.note ? ` · ${event.note}` : ""}
                </p>
              </li>
            ))}
          </ol>

          <ul className="mt-6 space-y-2 border-t border-ink/10 pt-4 text-sm">
            {order.items.map((item, i) => (
              <li key={`${item.name}-${i}`} className="flex justify-between gap-4">
                <span className="text-ink">
                  {item.name}{" "}
                  <span className="text-taupe">({item.size}, {item.color}) ×{item.qty}</span>
                </span>
                <span className="shrink-0 text-ink-soft">
                  {formatPrice(item.unitPrice * item.qty)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex justify-between text-sm">
            <span className="text-ink-soft">Delivery</span>
            <span className="text-taupe">
              {order.deliveryCharge === null
                ? "—"
                : formatPrice(order.deliveryCharge)}
            </span>
          </div>

          <div className="mt-2 flex justify-between border-t border-ink/10 pt-3 text-sm">
            <span className="font-medium text-ink">Total</span>
            <span className="font-medium text-ink">{formatPrice(order.total)}</span>
          </div>

          <div className="mt-6 rounded-sm border border-mauve/50 bg-rose/40 p-4 text-xs leading-relaxed text-ink-soft">
            <strong className="font-semibold text-ink">Shipping:</strong>{" "}
            {order.courier.name
              ? `${order.courier.name} · Tracking ${order.courier.trackingNumber ?? "—"}${
                  order.courier.trackingUrl
                    ? ` · ${order.courier.trackingUrl}`
                    : ""
                }`
              : "Courier details will appear here once your order is dispatched."}
          </div>

          <p className="mt-4 text-xs text-taupe">
            Payment: {order.payment.method} ·{" "}
            {order.payment.status === "verified"
              ? "verified"
              : order.payment.status === "rejected"
                ? "rejected — please contact us"
                : "pending verification"}
          </p>
        </div>
      )}
    </div>
  );
}
