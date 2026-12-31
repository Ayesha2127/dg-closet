"use client";

import Image from "next/image";
import { useState } from "react";

/** Customer review photos shipped in public/dg-reviews (dg-review-1 … 33). */
const REVIEW_COUNT = 33;

const reviews = Array.from(
  { length: REVIEW_COUNT },
  (_, i) => `/dg-reviews/dg-review-${i + 1}.jpg`,
);

function ReviewRow({ decorative = false }: { decorative?: boolean }) {
  return (
    <div
      className="flex w-max shrink-0 gap-5 pr-5"
      aria-hidden={decorative ? "true" : undefined}
    >
      {reviews.map((src, i) => (
        <div
          key={src}
          className="relative aspect-[4/5] w-[calc((100vw-37px)/2)] shrink-0 overflow-hidden rounded-full border-2 border-mauve bg-ivory-deep shadow-soft md:w-[calc((100vw-77px)/4)] lg:w-[calc((100vw-117px)/6)]"
        >
          <Image
            src={src}
            alt={decorative ? "" : `Happy customer ${i + 1}`}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 25vw, 17vw"
            quality={65}
            className="object-contain"
          />
        </div>
      ))}
    </div>
  );
}

export default function HappyCustomers() {
  const [paused, setPaused] = useState(false);
  return (
    <section
      aria-labelledby="happy-customers-heading"
      className="bg-gradient-to-b from-ivory via-rose/40 to-ivory"
    >
      <div className="py-14">
        <div className="mx-auto max-w-[1400px] px-5 text-center sm:px-8">
          <div className="flex justify-center">
            <p className="eyebrow">Loved by you</p>
          </div>
          <h2
            id="happy-customers-heading"
            className="mt-4 font-serif text-5xl leading-none sm:text-6xl lg:text-7xl"
          >
            <span className="italic text-mauve-deep">Happy</span>{" "}
            <span className="text-ink">Customers</span>
          </h2>
        </div>

        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => setPaused((value) => !value)}
            aria-pressed={paused}
            className="rounded-full border border-mauve-deep/50 bg-ivory px-4 py-2 text-xs font-medium uppercase tracking-[0.15em] text-mauve-deep transition-colors hover:bg-rose"
          >
            {paused ? "Resume gallery" : "Pause gallery"}
          </button>
        </div>

        <div className="mt-8 overflow-hidden">
          <div
            className={`flex w-max animate-marquee hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] ${
              paused ? "[animation-play-state:paused]" : ""
            }`}
          >
            <ReviewRow />
            <ReviewRow decorative />
          </div>
        </div>
      </div>
    </section>
  );
}
