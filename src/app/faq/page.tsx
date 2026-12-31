import type { Metadata } from "next";
import Image from "next/image";
import { readStoreConfig } from "@/lib/server/store-config";
import type { DeliveryCharges } from "@/config/delivery";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about ordering, payments, delivery, sizing and more at DG Closet.",
  alternates: { canonical: "/faq" },
};

export const dynamic = "force-dynamic";

function faqsFor(charges: DeliveryCharges): { q: string; a: string | string[] }[] {
  return [
    {
      q: "Where can I find the size chart?",
      a: "A size chart is attached with all collections. You can view it on every product page before placing your order — full measurements for S, M and L are listed there.",
    },
    {
      q: "How can I place an order?",
      a: "You can place an order directly through our website. Simply browse our collection, select your desired outfit, choose your size and color, and proceed to checkout.",
    },
    {
      q: "Do you offer Cash on Delivery (COD)?",
      a: "Currently, we accept online payments only. Cash on Delivery is not available.",
    },
    {
      q: "What payment methods do you accept?",
      a: "We accept online bank transfers. Customers are required to upload payment proof during the checkout process.",
    },
    {
      q: "Do you deliver all across Pakistan?",
      a: "Yes! We deliver nationwide across Pakistan, including Karachi and other major cities.",
    },
    {
      q: "What are your delivery charges?",
      a: [`Karachi: Rs. ${charges.karachi}`, `Other cities: Rs. ${charges.outsideKarachi}`],
    },
    {
      q: "How long does delivery take?",
      a: "Delivery timelines may vary depending on your location and order availability. You will receive updates regarding your order status.",
    },
    {
      q: "Can I customize my outfit?",
      a: "Customization requests may be submitted while placing your order. Availability depends on the selected design and customization requirements.",
    },
    {
      q: "Can I change or cancel my order after placing it?",
      a: "If you wish to make changes or cancel your order, please contact us as soon as possible. Requests can only be accommodated before your order is processed.",
    },
    {
      q: "How can I track my order?",
      a: "Once your order is confirmed, you can use the order tracking option on our website to check its current status.",
    },
    {
      q: "What if I receive a damaged or incorrect item?",
      a: "If you receive a damaged or incorrect item, please contact our support team with your order details and clear pictures so we can review the issue and assist you.",
    },
  ];
}

export default async function FaqPage() {
  const cfg = await readStoreConfig();
  const faqs = faqsFor(cfg.deliveryCharges);
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-14 sm:px-8">
      <p className="text-xs uppercase tracking-[0.3em] text-taupe">DG Closet</p>
      <h1 className="mt-3 font-serif text-4xl text-ink sm:text-5xl">
        Frequently Asked Questions
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
        Everything you need to know about ordering, payments, delivery and
        sizing. Can&apos;t find your answer? Reach us through the{" "}
        <a href="/contact" className="underline transition-colors hover:text-mauve-deep">
          contact page
        </a>
        .
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem] lg:items-start">
        <ol className="space-y-5">
          {faqs.map((faq, i) => (
            <li key={faq.q} className="rounded-sm border-2 border-mauve-deep bg-ivory-deep/60 p-6">
              <h2 className="font-serif text-lg text-ink sm:text-xl">
                <span className="mr-2 text-mauve-deep">{i + 1}.</span>
                {faq.q}
              </h2>
              {Array.isArray(faq.a) ? (
                <ul className="mt-3 space-y-1.5">
                  {faq.a.map((line) => (
                    <li key={line} className="text-sm leading-relaxed text-ink-soft">{line}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{faq.a}</p>
              )}
              {i === 0 && (
                <div className="relative mt-5 aspect-[3/2] w-full max-w-md overflow-hidden rounded-sm border border-mauve-deep/40 bg-white">
                  <Image
                    src="/size-chart.png"
                    alt="DG Closet size chart with chest, hip, shoulder and length measurements for S, M and L"
                    fill
                    sizes="(max-width: 640px) 90vw, 448px"
                    className="object-contain"
                  />
                </div>
              )}
            </li>
          ))}
        </ol>

        <aside className="rounded-sm border-2 border-mauve-deep bg-rose/40 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-chocolate">Quick reminders</p>
          <span className="mt-2 block h-px w-8 bg-mauve-deep" />
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink-soft">
            <li><strong className="font-medium text-ink">Online payment only</strong> — no cash on delivery.</li>
            <li>
              <strong className="font-medium text-ink">Delivery charges</strong> — Karachi Rs.{" "}
              {cfg.deliveryCharges.karachi}, other cities Rs. {cfg.deliveryCharges.outsideKarachi}.
            </li>
            <li><strong className="font-medium text-ink">Size chart</strong> — attached with all collections (S, M, L).</li>
            <li>
              <strong className="font-medium text-ink">Track your order</strong> —{" "}
              <a href="/track" className="underline transition-colors hover:text-mauve-deep">order tracking page</a>.
            </li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
