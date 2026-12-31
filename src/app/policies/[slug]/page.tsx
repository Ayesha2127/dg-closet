import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DEFAULT_DELIVERY_CHARGES } from "@/config/delivery";

type Item = string | { text: string; sub: string[] };
type Section = { heading: string; items: Item[] };
type Policy = {
  title: string;
  sections?: Section[];
  note?: string;
  intro?: string[];
  outro?: string;
};

/** Rates come from the single delivery source of truth — never hardcoded. */
const DELIVERY_CHARGE_LINES = [
  `Karachi: PKR ${DEFAULT_DELIVERY_CHARGES.karachi.toLocaleString("en-PK")}`,
  `Outside Karachi: PKR ${DEFAULT_DELIVERY_CHARGES.outsideKarachi.toLocaleString("en-PK")}`,
];

const policies: Record<string, Policy> = {
  shipping: {
    title: "Shipping policy",
    sections: [
      {
        heading: "Delivery policy",
        items: [
          "Delivery is available within Pakistan only.",
          {
            text: "Delivery charges:",
            sub: DELIVERY_CHARGE_LINES,
          },
          "Orders will be delivered within 7 working days.",
        ],
      },
      {
        heading: "International shipping",
        items: ["DG Closet currently does not offer international delivery."],
      },
      {
        heading: "Payment policy",
        items: [
          "All orders require 100% advance online payment.",
          "Cash on Delivery (COD) is not available.",
          "Orders will only be processed once payment has been received and confirmed.",
        ],
      },
    ],
  },
  returns: {
    title: "Returns & exchanges",
    sections: [
      {
        heading: "Order cancellation",
        items: ["Once payment has been completed, orders cannot be cancelled."],
      },
      {
        heading: "Return & exchange policy",
        items: [
          "Products are not eligible for exchange.",
          "If a sizing issue occurs due to DG Closet's mistake, the dress will be fixed accordingly.",
          "Exchanges will not be offered in such cases.",
        ],
      },
      {
        heading: "Refund policy",
        items: [
          "Refunds are only applicable if the ordered dress becomes out of stock.",
          "No refunds will be provided for other reasons.",
        ],
      },
      {
        heading: "Size customization & modifications",
        items: [
          "Size customization is available upon request.",
          "Any additional changes or modifications to dresses will incur extra charges.",
          "Customers should provide accurate measurements when requesting customized sizes.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro: [
      "Last Updated: December 2026",
      "At DG CLOSET, we respect your privacy and are committed to protecting your personal information. This Privacy Policy explains how we collect, use, store, and protect your information when you visit our website or place an order.",
    ],
    sections: [
      {
        heading: "Information we collect",
        items: [
          "When you browse our website or place an order, we may collect the following information:",
          "Full Name",
          "Phone Number",
          "Email Address",
          "Delivery Address",
          "Order Details",
          "Payment Confirmation Screenshots",
          "Other information voluntarily provided by customers.",
        ],
      },
      {
        heading: "How we use your information",
        items: [
          "We use the collected information to:",
          "Process and confirm customer orders.",
          "Verify online payments.",
          "Arrange order delivery.",
          "Send order confirmations and delivery updates through email or other communication channels.",
          "Respond to customer inquiries.",
          "Improve our website and shopping experience.",
        ],
      },
      {
        heading: "Payment information",
        items: [
          "DG CLOSET currently accepts online payments only. Customers may be required to upload a payment confirmation screenshot to verify their transactions.",
          "We do not intend to collect or store customers' bank account passwords, PINs, or OTPs.",
        ],
      },
      {
        heading: "Protection of personal information",
        items: [
          "We take reasonable measures to protect customers' personal information against unauthorized access, misuse, alteration, or disclosure.",
          "However, no online platform can guarantee complete security of information transmitted over the internet.",
        ],
      },
      {
        heading: "Sharing of information",
        items: [
          "We do not sell or rent customers' personal information to third parties.",
          "Customer information may only be shared with relevant service providers, such as delivery partners or technical service providers, when necessary to process orders and provide our services.",
        ],
      },
      {
        heading: "Cookies and website usage",
        items: [
          "Our website may use cookies or similar technologies to improve website functionality, understand visitor activity, and enhance the overall browsing experience.",
          "Customers can manage or disable cookies through their browser settings.",
        ],
      },
      {
        heading: "Data retention",
        items: [
          "We retain customer information only for as long as reasonably necessary to fulfill orders, maintain business records, resolve disputes, and meet applicable legal requirements.",
        ],
      },
      {
        heading: "Customer privacy rights",
        items: [
          "Customers may contact us to request access to, correction of, or deletion of their personal information, subject to applicable legal and business record-keeping requirements.",
        ],
      },
      {
        heading: "Third-party services",
        items: [
          "Our website may use third-party services for payments, email notifications, website hosting, analytics, or order delivery. These services may process information according to their own privacy policies.",
        ],
      },
      {
        heading: "Changes to this privacy policy",
        items: [
          "DG CLOSET reserves the right to update or modify this Privacy Policy whenever necessary. Any changes will be published on this page with an updated revision date.",
        ],
      },
      {
        heading: "Contact us",
        items: [
          "If you have any questions or concerns regarding this Privacy Policy or the handling of your personal information, please contact us through our website's Contact Us section.",
        ],
      },
    ],
    outro: "DG CLOSET — Your Style, Your Statement.",
  },
  terms: {
    title: "Terms of service",
    sections: [
      {
        heading: "Payment policy",
        items: [
          "All orders require 100% advance online payment.",
          "Cash on Delivery (COD) is not available.",
          "Orders will only be processed once payment has been received and confirmed.",
        ],
      },
      {
        heading: "Order cancellation",
        items: ["Once payment has been completed, orders cannot be cancelled."],
      },
      {
        heading: "Delivery policy",
        items: [
          "Delivery is available within Pakistan only.",
          {
            text: "Delivery charges:",
            sub: DELIVERY_CHARGE_LINES,
          },
          "Orders will be delivered within 7 working days.",
        ],
      },
      {
        heading: "Size customization & modifications",
        items: [
          "Size customization is available upon request.",
          "Any additional changes or modifications to dresses will incur extra charges.",
          "Customers should provide accurate measurements when requesting customized sizes.",
        ],
      },
      {
        heading: "Return & exchange policy",
        items: [
          "Products are not eligible for exchange.",
          "If a sizing issue occurs due to DG Closet's mistake, the dress will be fixed accordingly.",
          "Exchanges will not be offered in such cases.",
        ],
      },
      {
        heading: "Refund policy",
        items: [
          "Refunds are only applicable if the ordered dress becomes out of stock.",
          "No refunds will be provided for other reasons.",
        ],
      },
      {
        heading: "International shipping",
        items: ["DG Closet currently does not offer international delivery."],
      },
      {
        heading: "General conditions",
        items: [
          "By placing an order, customers agree to all the terms and conditions mentioned above.",
          "DG Closet reserves the right to update its policies when necessary.",
        ],
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(policies).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const policy = policies[slug];
  // Real 404 status for unknown policy slugs (before any streaming starts).
  if (!policy) notFound();
  return { title: policy.title, alternates: { canonical: `/policies/${slug}` } };
}

function SectionList({ section, index }: { section: Section; index: number }) {
  return (
    <section className="mt-9 first:mt-0">
      <h2 className="font-serif text-2xl text-ink sm:text-[1.7rem]">
        {index + 1}. {section.heading}
      </h2>
      <ul className="mt-3 space-y-2.5">
        {section.items.map((item, i) =>
          typeof item === "string" ? (
            <li key={i} className="flex gap-3 text-sm leading-relaxed text-ink-soft">
              <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-mauve-deep" />
              <span>{item}</span>
            </li>
          ) : (
            <li key={i} className="flex gap-3 text-sm leading-relaxed text-ink-soft">
              <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-mauve-deep" />
              <span>
                {item.text}
                <ul className="mt-2 space-y-1.5 pl-1">
                  {item.sub.map((s) => (
                    <li key={s} className="flex gap-3">
                      <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-mauve/80" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </span>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = policies[slug];
  if (!policy) notFound();

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-14 sm:px-8">
      <p className="text-xs uppercase tracking-[0.3em] text-taupe">DG Closet</p>
      <h1 className="mt-3 font-serif text-4xl text-ink sm:text-5xl">
        {policy.title}
      </h1>

      {policy.sections && (
        <div className="mt-10 max-w-2xl">
          {policy.intro?.map((para, i) => (
            <p
              key={i}
              className={
                i === 0
                  ? "text-xs uppercase tracking-[0.2em] text-taupe"
                  : "mt-4 text-sm leading-relaxed text-ink-soft"
              }
            >
              {para}
            </p>
          ))}
          <div className={policy.intro ? "mt-9" : undefined}>
            {policy.sections.map((section, i) => (
              <SectionList key={section.heading} section={section} index={i} />
            ))}
          </div>
          {policy.outro ? (
            <p className="mt-10 font-serif text-lg italic text-mauve-deep">
              {policy.outro}
            </p>
          ) : (
            !policy.intro && (
              <p className="mt-10 text-xs uppercase tracking-[0.2em] text-taupe">
                Last updated · {new Date().getFullYear()}
              </p>
            )
          )}
        </div>
      )}

      <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {Object.entries(policies).map(([key, value]) => (
          <Link
            key={key}
            href={`/policies/${key}`}
            className="text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            {value.title}
          </Link>
        ))}
      </div>
    </div>
  );
}
