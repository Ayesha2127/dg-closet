import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description: "The story and philosophy behind DG Closet.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="pb-24">
      <div className="mx-auto max-w-[1400px] px-5 pt-14 sm:px-8">
        <p className="text-xs uppercase tracking-[0.3em] text-taupe">DG Closet</p>
        <h1 className="mt-3 font-serif text-4xl italic leading-none tracking-tight text-ink sm:text-5xl">About the brand</h1>
      </div>

      {/* Band 1 — image left, opening text right. */}
      <div className="mx-auto mt-10 grid max-w-[1400px] items-center gap-8 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] border-2 border-mauve-deep bg-blush/40">
          <Image
            src="/about1.jpeg"
            alt="DG Closet editorial"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            quality={65}
            className="object-cover"
            priority
          />
        </div>

        <div className="lg:pl-4">
          <span className="block h-px w-10 bg-mauve" />
          <p className="mt-6 font-serif text-3xl leading-snug text-ink sm:text-4xl">
            DG Closet is a feminine premium clothing brand — calm, refined, and
            timeless by design.
          </p>
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-soft sm:text-base">
            <p>
              Our clothing is made for women who want to feel put-together
              without shouting for attention. Soft palettes, considered
              silhouettes, and pieces that layer easily into everyday life.
            </p>
            <p>
              Every collection is curated to feel like part of the same
              wardrobe — wearable together, distinct on their own, and designed
              to stay relevant beyond a single season. From festive formalwear
              to everyday essentials, each piece is chosen for how it makes you
              feel the moment you put it on.
            </p>
          </div>
        </div>
      </div>

      {/* Band 2 — text left, second image right (text sits between the images). */}
      <div className="mx-auto mt-12 grid max-w-[1400px] items-center gap-8 px-5 sm:px-8 lg:mt-16 lg:grid-cols-2 lg:gap-16">
        <div className="order-2 lg:order-1 lg:pr-4">
          <span className="block h-px w-10 bg-mauve" />
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-soft sm:text-base">
            <p>
              We believe elegance is quiet. That is why our designs lean on
              refined detailing, flattering cuts, and fabrics that feel as good
              as they look — so you can move through your day with ease and
              grace.
            </p>
            <p>
              DG Closet sells online only, with secure online payment at
              checkout. Orders can be tracked securely with your order number,
              and our team is always a message away if you need help with
              sizing, styling, or anything else.
            </p>
          </div>
        </div>

        <div className="order-1 relative aspect-[4/5] overflow-hidden rounded-[1.25rem] border-2 border-mauve-deep bg-blush/40 lg:order-2">
          <Image
            src="/about2.jpeg"
            alt="DG Closet tags arranged on fabric"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            quality={65}
            className="object-cover"
          />
        </div>
      </div>

      {/* Closing band — note + calls to action. */}
      <div className="mx-auto mt-12 max-w-[1400px] px-5 sm:px-8 lg:mt-16">
        <div className="mx-auto max-w-2xl rounded-sm border border-mauve/50 bg-rose/30 px-6 py-8 text-center sm:px-10 sm:py-10">
          <p className="text-sm leading-relaxed text-ink-soft sm:text-base">
            Thank you for being part of our story. We are just getting started —
            and we cannot wait to dress you for the moments that matter.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <Link
              href="/collections"
              className="inline-block rounded-full bg-ink px-8 py-3.5 text-xs font-medium uppercase tracking-[0.25em] text-ivory transition-colors duration-300 hover:bg-mauve-deep"
            >
              Shop the collection
            </Link>
            <Link
              href="/contact"
              className="inline-block border-b border-ink/40 pb-1 text-xs font-medium uppercase tracking-[0.25em] text-ink transition-colors hover:border-mauve-deep hover:text-mauve-deep"
            >
              Get in touch
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
