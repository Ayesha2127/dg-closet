import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Men's Collection",
  description: "The DG Closet men's collection is launching soon.",
  alternates: { canonical: "/collections/mens" },
};

export default function MensCollectionPage() {
  return (
    <div className="relative isolate flex min-h-[75svh] items-center justify-center overflow-hidden bg-gradient-to-b from-rose/60 via-ivory to-ivory-deep px-5 py-24 text-center">
      {/* soft pink accents */}
      <div className="absolute -left-32 top-10 h-96 w-96 rounded-full bg-mauve/25 blur-3xl" />
      <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-blush blur-3xl" />

      <div className="relative max-w-lg animate-reveal">
        <p className="eyebrow justify-center">DG Closet</p>
        <h1 className="mt-5 font-serif text-5xl leading-tight text-chocolate sm:text-6xl">
          Men&apos;s Collection
        </h1>
        <span className="mt-6 inline-block rounded-full bg-mauve-deep px-5 py-2 text-[0.65rem] font-medium uppercase tracking-[0.3em] text-white">
          Launching soon
        </span>
        <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
          We are crafting something refined for him — the same quiet
          luxury, the same attention to detail. Stay close; it arrives soon.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-6">
          <Link href="/contact" className="btn-primary">
            Get notified
          </Link>
          <Link href="/collections" className="link-underline text-chocolate">
            Shop women&apos;s
          </Link>
        </div>
      </div>
    </div>
  );
}
