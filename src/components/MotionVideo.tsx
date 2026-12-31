"use client";

import { useRef } from "react";
import Image from "next/image";
import { usePrefersReducedMotion } from "@/components/use-prefers-reduced-motion";
import { useAutoplayInView } from "@/components/use-autoplay-in-view";
import { useDesktopMedia } from "@/components/use-desktop-media";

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
  const isDesktop = useDesktopMedia();
  useAutoplayInView(ref, reducedMotion || !isDesktop);

  if (!isDesktop) {
    return poster ? (
      <Image
        src={poster}
        alt=""
        aria-hidden="true"
        fill
        sizes="(max-width: 640px) 50vw, 25vw"
        quality={65}
        className={className}
      />
    ) : null;
  }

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
