"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { formatPrice } from "@/data/products";

type LastOrder = {
  orderNumber: string;
  createdAt: string;
  status: string;
  items: { name: string; size: string; color: string; qty: number; unitPrice: number }[];
  subtotal: number;
  deliveryCharge: number | null;
  total: number;
  paymentMethod: string;
  customerName: string;
  customerEmail: string;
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

export default function OrderConfirmedPage() {
  const [order, setOrder] = useState<LastOrder | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("dg-last-order");
      if (raw) setOrder(JSON.parse(raw) as LastOrder);
    } catch {
      // ignore
    }
    setChecked(true);
  }, []);

  if (!checked) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center text-sm text-ink-soft">
        Loading your order…
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <p className="font-serif text-3xl text-ink">No recent order to show</p>
        <p className="mt-3 text-sm text-ink-soft">
          You can look up any order securely from the tracking page.
        </p>
        <Link href="/track" className="btn-primary mt-8">
          Track an order
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-14 sm:px-8">
      <div className="relative aspect-[16/7] w-full overflow-hidden rounded-[1.75rem] bg-ivory-deep">
        <Image
          src="/thankyou.jpeg"
          alt=""
          fill
          priority
          sizes="(max-width: 768px) 100vw, 768px"
          className="object-cover"
        />
      </div>
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mauve-deep text-white" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <p className="eyebrow justify-center mt-6">Order received</p>
        <h1 className="mt-3 font-serif text-4xl text-ink sm:text-5xl">
          Thank you, {order.customerName.split(" ")[0]}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">
          Your order has been created and your payment screenshot has been
          received. The DG Closet team will verify the payment and confirm your
          order.
        </p>
      </div>

      <div className="mt-10 rounded-sm border-2 border-mauve-deep bg-ivory-deep/60 p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-ink/10 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-taupe">Order number</p>
            <p className="mt-1 font-mono text-lg text-ink">{order.orderNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-[0.2em] text-taupe">Status</p>
            <p className="mt-1 text-sm font-medium text-mauve-deep">
              {statusLabels[order.status] ?? order.status}
            </p>
          </div>
        </div>

        <ul className="mt-5 space-y-3">
          {order.items.map((item, i) => (
            <li key={`${item.name}-${i}`} className="flex justify-between gap-4 text-sm">
              <span className="text-ink">
                {item.name}{" "}
                <span className="text-taupe">
                  ({item.size}, {item.color}) ×{item.qty}
                </span>
              </span>
              <span className="shrink-0 text-ink-soft">
                {formatPrice(item.unitPrice * item.qty)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-5 space-y-2 border-t border-ink/10 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-soft">Subtotal</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-soft">Delivery</dt>
            <dd className="text-taupe">
              {order.deliveryCharge === null ? "—" : formatPrice(order.deliveryCharge)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-ink/10 pt-2">
            <dt className="font-medium text-ink">Total</dt>
            <dd className="font-medium text-ink">{formatPrice(order.total)}</dd>
          </div>
        </dl>

        <p className="mt-4 text-xs leading-relaxed text-taupe">
          Payment method: {order.paymentMethod} · A confirmation email will be
          sent once transactional email is configured.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-5">
        <Link href="/track" className="btn-primary">
          Track my order
        </Link>
        <Link href="/collections" className="btn-outline">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
