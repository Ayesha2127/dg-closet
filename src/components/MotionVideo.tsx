"use client";

import { useRef } from "react";
import { usePrefersReducedMotion } from "@/components/use-prefers-reduced-motion";
import { useAutoplayInView } from "@/components/use-autoplay-in-view";

export default function MotionVideo({
  src,
  poster,
  className,
  label,
}: {
  src: string;
  poster?: string | undefined;
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  useAutoplayInView(ref, reducedMotion);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={className}
    />
  );
}
