import type { Metadata } from "next";
import { getPublicStoreConfig } from "@/lib/server/public-data";
import { INSTAGRAM } from "@/config/social";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with DG Closet.",
  alternates: { canonical: "/contact" },
};

export const revalidate = 60;

export default async function ContactPage() {
  const cfg = await getPublicStoreConfig();
  const contactEmail = cfg.contactEmail;

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-14 sm:px-8">
      <p className="text-xs uppercase tracking-[0.3em] text-taupe">DG Closet</p>
      <h1 className="mt-3 font-serif text-4xl italic leading-none tracking-tight text-ink sm:text-5xl">Contact</h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
        Questions about an order, a piece, or a collaboration? Message us — we
        reply as soon as we can.
      </p>

      <div className="mt-10 grid max-w-3xl gap-5 sm:grid-cols-2">
        <div className="rounded-sm border-2 border-mauve-deep bg-ivory-deep/60 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-chocolate">
            Email
          </p>
          {contactEmail ? (
            <>
              <a
                href={`mailto:${contactEmail}`}
                className="mt-3 block break-all font-medium text-ink transition-colors hover:text-mauve-deep"
              >
                {contactEmail}
              </a>
              <p className="mt-2 text-xs text-taupe">
                Order questions, sizing help and collaborations.
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-ink-soft">
              Pending client configuration — the official DG Closet email
              address will be published here.
            </p>
          )}
        </div>

        <div className="rounded-sm border-2 border-mauve-deep bg-ivory-deep/60 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-chocolate">
            Instagram
          </p>
          <a
            href={INSTAGRAM.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 block font-medium text-ink transition-colors hover:text-mauve-deep"
          >
            {INSTAGRAM.handle}
          </a>
          <p className="mt-2 text-xs text-taupe">
            Tap <strong>Message</strong> on our profile to chat with us
            directly in the Instagram app.
          </p>
        </div>

        <div className="rounded-sm border-2 border-mauve-deep bg-ivory-deep/60 p-6 sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-chocolate">
            Online only
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            DG Closet is an online brand — there is no walk-in location or
            phone line. Everything (orders, payments and support) happens
            online through this website and our Instagram.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            We don&apos;t keep fixed business hours — message us on Instagram
            at any time and our team will get back to you. For quick answers
            about orders, payment, delivery and sizing, browse our{" "}
            <a
              href="/faq"
              className="underline transition-colors hover:text-mauve-deep"
            >
              FAQ
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
