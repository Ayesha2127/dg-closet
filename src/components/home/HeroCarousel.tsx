"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/use-prefers-reduced-motion";

export type HeroVideoSlide = {
  /** The hero video itself — always the actual slide media. */
  src: string;
  /** First frame, used as poster + letterbox backdrop + error fallback. */
  poster: string;
  eyebrow: string;
  /** Plain part of the headline. */
  headline: string;
  /** Italic accent phrase — the emotional hook. */
  accent: string;
  sub: string;
};

/** Each slide holds its (looping) video for this long before advancing. */
const SLIDE_MS = 10_000;

/**
 * Hero video carousel: slides move horizontally right-to-left (the next
 * video enters from the right) and loop back to the first video after the
 * last one via a cloned first panel. Videos are vertical — they are shown
 * uncropped (`object-contain`) over a blurred poster backdrop so no outfit
 * detail is cut. Auto-rotation is pausable (WCAG 2.2.2) and stops entirely
 * for `prefers-reduced-motion` users until they press play.
 */
export default function HeroCarousel({ slides }: { slides: HeroVideoSlide[] }) {
  const count = slides.length;
  // 0..count-1 are the real slides, `count` is the cloned first panel that
  // makes the wrap from the last slide to the first advance right-to-left.
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const reduced = usePrefersReducedMotion();
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  // Reduced motion: start paused (no autoplay, no auto-rotation); the
  // explicit play button still lets the visitor opt in.
  useEffect(() => {
    if (reduced) setPaused(true);
  }, [reduced]);

  // Auto-rotate: each slide's video loops seamlessly until the slide timer
  // elapses, then the carousel advances.
  useEffect(() => {
    if (paused || index >= count) return;
    const t = window.setTimeout(() => setIndex((i) => i + 1), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [index, paused, count]);

  // Play only the active panel's video.
  useEffect(() => {
    let cancelled = false;
    const videos = videoRefs.current;
    const timers: number[] = [];
    const playActive = () => {
      if (cancelled) return;
      videos.forEach((video, i) => {
        if (!video) return;
        if (i === index && !paused && !failed[i % count]) {
          video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      });
    };

    if (document.readyState === "complete") {
      timers.push(window.setTimeout(playActive, 100));
    } else {
      window.addEventListener("load", playActive, { once: true });
      timers.push(window.setTimeout(playActive, 1200));
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", playActive);
      timers.forEach((timer) => window.clearTimeout(timer));
      videos.forEach((video) => video?.pause());
    };
  }, [index, paused, failed, count]);

  // After the transition into the cloned first panel completes, snap back
  // to the real first panel without animation so the loop is seamless.
  const onTrackTransitionEnd = useCallback(() => {
    if (index !== count) return;
    setAnimate(false);
    setIndex(0);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setAnimate(true)),
    );
  }, [index, count]);

  const goTo = useCallback(
    (target: number) => {
      if (target === index) return;
      if (index >= count) {
        // Currently on the wrap clone — snap silently, then show the target.
        setAnimate(false);
        setIndex(target);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setAnimate(true)),
        );
        return;
      }
      setIndex(target);
    },
    [index, count],
  );

  const markFailed = useCallback((i: number) => {
    setFailed((f) => ({ ...f, [i % count]: true }));
  }, [count]);

  const current = slides[index % count];

  return (
    <section className="relative isolate -mt-24 min-h-[100svh] overflow-hidden bg-ivory-deep">
      {/* Video track — horizontal slides, the next one enters from the right. */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          onTransitionEnd={onTrackTransitionEnd}
          className={`flex h-full w-full ${
            animate
              ? "transition-transform duration-[800ms] ease-soft"
              : ""
          }`}
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {Array.from({ length: count + 1 }).map((_, i) => {
            const slide = slides[i % count];
            const isFailed = failed[i % count];
            return (
              <div
                key={`${slide.src}-${i}`}
                className="relative h-full w-full shrink-0"
              >
                {/* Blurred poster fills the letterbox around vertical video. */}
                <Image
                  src={slide.poster}
                  alt=""
                  fill
                  aria-hidden="true"
                  sizes="100vw"
                  className="scale-110 object-cover blur-2xl brightness-[0.92]"
                />
                {isFailed ? (
                  // Video failed to load — keep the poster, text and CTA usable.
                  <Image
                    src={slide.poster}
                    alt=""
                    fill
                    sizes="100vw"
                    className="relative object-contain"
                  />
                ) : (
                  <video
                    ref={(el) => {
                      videoRefs.current[i] = el;
                    }}
                    src={slide.src}
                    poster={slide.poster}
                    muted
                    loop
                    playsInline
                    preload="none"
                    onError={() => markFailed(i)}
                    aria-hidden="true"
                    className="relative h-full w-full object-contain"
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Warm rose overlay — keeps text readable over every video. */}
        <div className="absolute inset-0 bg-gradient-to-t from-ivory via-rose/75 to-transparent sm:bg-gradient-to-r sm:from-ivory sm:via-rose/70 sm:to-transparent" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ivory/70 to-transparent" />
      </div>

      {/* Content — headline follows the slide, the CTA stays on every slide. */}
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1400px] flex-col justify-end px-5 pb-24 pt-32 sm:px-8 sm:pb-28">
        <div key={index} className="max-w-xl animate-reveal">
          <p className="eyebrow">{current.eyebrow}</p>
          <h1 className="mt-5 font-serif text-5xl leading-[1.05] tracking-tight text-chocolate sm:text-6xl md:text-7xl">
            {current.headline}{" "}
            <span className="italic text-mauve-deep">{current.accent}</span>.
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
            {current.sub}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <Link href="/collections" className="btn-primary">
              Shop the collection
            </Link>
            <Link href="/about" className="link-underline text-chocolate">
              Our story
            </Link>
          </div>
        </div>
      </div>

      {/* Slide dots + pause/play (WCAG 2.2.2 — moving content can be paused). */}
      <div className="absolute inset-x-0 bottom-7 z-10 flex items-center justify-center gap-2.5">
        {slides.map((s, i) => (
          <button
            key={`${s.src}-dot-${i}`}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === index % count}
            onClick={() => goTo(i)}
            className="group flex h-8 min-w-8 items-center justify-center rounded-full"
          >
            <span
              aria-hidden="true"
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === index % count
                  ? "w-7 bg-mauve-deep"
                  : "w-1.5 bg-mauve/70 group-hover:bg-mauve"
              }`}
            />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? "Play slideshow" : "Pause slideshow"}
          className="ml-3 flex h-8 w-8 items-center justify-center rounded-full border border-mauve-deep/50 bg-ivory/80 text-mauve-deep transition-colors hover:bg-ivory"
        >
          {paused ? (
            <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              <path d="M2.5 1.5v9l7-4.5-7-4.5z" />
            </svg>
          ) : (
            <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              <rect x="2.5" y="1.5" width="2.5" height="9" rx="0.8" />
              <rect x="7" y="1.5" width="2.5" height="9" rx="0.8" />
            </svg>
          )}
        </button>
      </div>
    </section>
  );
}
