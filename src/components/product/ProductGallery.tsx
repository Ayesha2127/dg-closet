"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { isVideoSrc } from "@/lib/catalog/types";
import { useDialogFocus } from "@/components/use-dialog-focus";
import { usePrefersReducedMotion } from "@/components/use-prefers-reduced-motion";

export default function ProductGallery({
  images,
  name,
  sizeChart,
}: {
  images: string[];
  name: string;
  /** Optional size-chart image shown as an extra thumbnail. */
  sizeChart?: string | null;
}) {
  const [active, setActive] = useState(0);
  const [chartOpen, setChartOpen] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  // Size-chart dialog: focus in, Tab trapped, Escape closes, focus restored.
  useDialogFocus(chartOpen, {
    onClose: () => setChartOpen(false),
    containerRef: chartRef,
  });
  const current = images[active] ?? images[0];
  const currentIsVideo = Boolean(current) && isVideoSrc(current);

  // Reduced motion: the gallery video is never started automatically.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (reducedMotion) {
      v.pause();
    } else {
      const p = v.play();
      if (p) p.catch(() => undefined);
    }
  }, [reducedMotion, active, current]);

  if (!current) {
    return (
      <div className="flex aspect-[3/4] items-center justify-center rounded-sm border-2 border-mauve-deep bg-ivory-deep px-6 text-center">
        <span className="font-serif text-2xl text-taupe">{name}</span>
      </div>
    );
  }

  return (
    <div>
      <div className="relative aspect-[3/4] overflow-hidden rounded-sm border-2 border-mauve-deep bg-ivory-deep">
        {currentIsVideo ? (
          <video
            key={current}
            ref={videoRef}
            src={current}
            muted
            loop
            playsInline
            controls
            preload="metadata"
            aria-label={`${name} — video ${active + 1}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <Image
            src={current}
            alt={`${name} — image ${active + 1}`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        )}
      </div>
      {(images.length > 1 || sizeChart) && (
        <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-5 sm:gap-3">
          {images.map((image, i) => {
            const thumbIsVideo = isVideoSrc(image);
            return (
              <button
                key={image}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`View ${thumbIsVideo ? "video" : "image"} ${i + 1}`}
                aria-current={i === active}
                className={`relative aspect-[3/4] overflow-hidden rounded-xl bg-ivory-deep transition-all ${
                  i === active && !chartOpen
                    ? "ring-2 ring-mauve-deep ring-offset-2 ring-offset-ivory"
                    : "opacity-70 hover:opacity-100"
                }`}
              >
                {thumbIsVideo ? (
                  <video
                    src={image}
                    preload="metadata"
                    muted
                    playsInline
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <Image
                    src={image}
                    alt=""
                    fill
                    sizes="10vw"
                    className="object-cover"
                  />
                )}
                {thumbIsVideo && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ivory/85 text-ink">
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
                        <path d="M3 1.5v9l7-4.5-7-4.5z" />
                      </svg>
                    </span>
                  </span>
                )}
              </button>
            );
          })}

          {sizeChart && (
            <button
              type="button"
              onClick={() => setChartOpen(true)}
              aria-label="View size chart"
              className="relative aspect-[3/4] overflow-hidden rounded-xl border border-mauve-deep/40 bg-rose/60 transition-all hover:bg-rose"
            >
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-1 text-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-mauve-deep" aria-hidden="true">
                  <path d="M3 8h18v8H3z" strokeLinejoin="round" />
                  <path d="M7 8v3M11 8v4M15 8v3M19 8v4" strokeLinecap="round" />
                </svg>
                <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-mauve-deep">
                  Size chart
                </span>
              </span>
            </button>
          )}
        </div>
      )}

      {/* Size chart viewer */}
      {chartOpen && sizeChart && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Size chart"
          onClick={() => setChartOpen(false)}
        >
          <div
            ref={chartRef}
            className="relative max-h-[85vh] w-full max-w-lg overflow-auto rounded-[1.25rem] border border-mauve/40 bg-ivory p-4 shadow-soft"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
                Size chart
              </p>
              <button
                type="button"
                onClick={() => setChartOpen(false)}
                aria-label="Close size chart"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:border-mauve-deep hover:text-mauve-deep"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-sm bg-ivory-deep">
              <Image
                src={sizeChart}
                alt={`Size chart for ${name}`}
                fill
                sizes="(max-width: 640px) 90vw, 512px"
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
