"use client";

import { useEffect, type RefObject } from "react";

export function useAutoplayInView(
  ref: RefObject<HTMLVideoElement | null>,
  disabled: boolean,
) {
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (disabled) {
      video.pause();
      return;
    }
    if (typeof IntersectionObserver === "undefined") {
      video.play().catch(() => undefined);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) video.play().catch(() => undefined);
          else video.pause();
        }
      },
      { rootMargin: "100px" },
    );
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [ref, disabled]);
}
