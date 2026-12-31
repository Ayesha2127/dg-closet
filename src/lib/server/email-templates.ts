/** DG Closet transactional email templates — responsive, brand-styled HTML. */
import { parseSafeHttpUrl } from "./url-safety";

const brand = {
  ivory: "#faf6f0",
  ink: "#1f1b18",
  inkSoft: "#575059",
  mauve: "#8b5f77",
  line: "#eadfe3",
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function htmlText(value: string): string {
  return escapeHtml(value).replace(/\n/g, "<br />");
}

export function baseTemplate(opts: {
  title: string;
  intro: string;
  rows?: { label: string; value: string }[];
  footerNote?: string;
  cta?: { label: string; href: string };
}): string {
  const rows = opts.rows?.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:20px 0;border:1px solid ${brand.line}">
        ${opts.rows
          .map(
            (r) => `<tr>
              <td style="padding:10px 14px;border-bottom:1px solid ${brand.line};font:13px/1.5 Arial,sans-serif;color:${brand.inkSoft};width:40%">${htmlText(r.label)}</td>
              <td style="padding:10px 14px;border-bottom:1px solid ${brand.line};font:13px/1.5 Arial,sans-serif;color:${brand.ink};font-weight:600">${htmlText(r.value)}</td>
            </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const safeHref = opts.cta ? parseSafeHttpUrl(opts.cta.href) : null;
  const cta = opts.cta && safeHref
    ? `<p style="margin:24px 0"><a href="${escapeHtml(safeHref)}" style="background:${brand.ink};color:#fff;padding:12px 26px;font:600 11px/1 Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;text-decoration:none">${htmlText(opts.cta.label)}</a></p>`
    : "";

  return `<!doctype html><html><body style="margin:0;background:${brand.ivory};padding:24px 12px">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid ${brand.line}">
      <div style="padding:22px 26px;border-bottom:1px solid ${brand.line}">
        <span style="font:700 26px/1 Georgia,serif;color:${brand.ink};letter-spacing:2px">DG CLOSET</span>
      </div>
      <div style="padding:26px">
        <h1 style="margin:0 0 10px;font:600 24px/1.25 Georgia,serif;color:${brand.ink}">${htmlText(opts.title)}</h1>
        <p style="margin:0;font:14px/1.6 Arial,sans-serif;color:${brand.inkSoft}">${htmlText(opts.intro)}</p>
        ${rows}
        ${cta}
        ${opts.footerNote ? `<p style="margin:18px 0 0;font:12px/1.6 Arial,sans-serif;color:${brand.inkSoft}">${htmlText(opts.footerNote)}</p>` : ""}
      </div>
      <div style="padding:16px 26px;border-top:1px solid ${brand.line};font:11px/1.5 Arial,sans-serif;color:${brand.inkSoft}">
        © DG Closet · Online payment only · No cash on delivery
      </div>
    </div>
  </body></html>`;
}

export function orderReceived(opts: {
  customerName: string;
  email: string;
  orderNumber: string;
  orderDate: string;
  /** Pre-formatted lines like "Qurbat E Qalb (M, Pastel Mauve) × 1". */
  items: string[];
  total: string;
  trackingUrl: string;
}) {
  return baseTemplate({
    title: "We have your order",
    intro: `Hello ${opts.customerName}, thank you for your order. We have received it and your payment proof.`,
    rows: [
      { label: "Order number", value: opts.orderNumber },
      { label: "Order date", value: opts.orderDate },
      { label: "Items", value: opts.items.join("\n") },
      { label: "Order total", value: opts.total },
      { label: "Sent to", value: opts.email },
    ],
    cta: { label: "Track your order", href: opts.trackingUrl },
    footerNote: "You will receive your order confirmation with full order details once your order is confirmed.",
  });
}

export function orderConfirmed(opts: {
  customerName: string;
  orderNumber: string;
  orderDate: string;
  items: string[];
  total: string;
  paymentStatus: string;
  trackingUrl: string;
}) {
  return baseTemplate({
    title: "Order confirmed",
    intro: `Hello ${opts.customerName}, your order is confirmed. We are preparing it for dispatch.`,
    rows: [
      { label: "Order number", value: opts.orderNumber },
      { label: "Order date", value: opts.orderDate },
      { label: "Items", value: opts.items.join("\n") },
      { label: "Order total", value: opts.total },
      { label: "Payment", value: opts.paymentStatus },
    ],
    cta: { label: "Track your order", href: opts.trackingUrl },
    footerNote: "You will receive another email with courier and tracking details once your order is dispatched.",
  });
}

export function paymentVerified(orderNumber: string, total: string) {
  return baseTemplate({
    title: "Payment verified",
    intro: "Your payment has been verified by the DG Closet team. Your order is now being prepared.",
    rows: [
      { label: "Order number", value: orderNumber },
      { label: "Order total", value: total },
    ],
  });
}

export function paymentRejected(orderNumber: string, note?: string) {
  return baseTemplate({
    title: "Payment needs attention",
    intro: `We could not verify the payment for your order.${note ? ` Note: ${note}` : ""} Please reply to this email or contact DG Closet so we can help.`,
    rows: [{ label: "Order number", value: orderNumber }],
  });
}

export function orderDispatched(
  orderNumber: string,
  courier: string,
  tracking: string,
  trackingUrl?: string,
) {
  const safeTrackingUrl = trackingUrl ? parseSafeHttpUrl(trackingUrl) : null;
  return baseTemplate({
    title: "Your order is on its way",
    intro: "Your order has been dispatched.",
    rows: [
      { label: "Order number", value: orderNumber },
      { label: "Courier", value: courier },
      { label: "Tracking number", value: tracking },
      ...(safeTrackingUrl ? [{ label: "Track online", value: safeTrackingUrl }] : []),
    ],
  });
}

export function orderDelivered(orderNumber: string) {
  return baseTemplate({
    title: "Order delivered",
    intro: "Your order has been marked as delivered. We hope you love it.",
    rows: [{ label: "Order number", value: orderNumber }],
    footerNote: "Questions about your order? Reply to this email.",
  });
}

export function adminNewOrder(orderNumber: string, itemCount: number) {
  return baseTemplate({
    title: "New order received",
    intro: "A new order has been placed on dgcloset and is waiting for payment verification.",
    rows: [
      { label: "Order number", value: orderNumber },
      { label: "Items", value: String(itemCount) },
    ],
    footerNote: "Open the admin dashboard to review the payment proof.",
  });
}
