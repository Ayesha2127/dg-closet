"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const SEEN_KEY = "dg-preloader-seen";

type Phase = "idle" | "shown" | "fading";

export default function Preloader() {
  const [phase, setPhase] = useState<Phase>("idle");

  useEffect(() => {
    if (sessionStorage.getItem(SEEN_KEY)) return;

    setPhase("shown");
    document.body.style.overflow = "hidden";

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      sessionStorage.setItem(SEEN_KEY, "1");
      document.body.style.overflow = "";
      setPhase("fading");
      window.setTimeout(() => setPhase("idle"), 750);
    };

    const onWindowLoad = () => window.setTimeout(finish, 500);
    window.addEventListener("load", onWindowLoad, { once: true });

    const primary = window.setTimeout(finish, 1300);
    const safety = window.setTimeout(finish, 3000);

    return () => {
      window.removeEventListener("load", onWindowLoad);
      window.clearTimeout(primary);
      window.clearTimeout(safety);
      document.body.style.overflow = "";
    };
  }, []);

  if (phase === "idle") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ivory transition-opacity duration-700 ease-soft ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <Image
        src="/logo.png"
        alt=""
        width={606}
        height={508}
        priority
        className="h-32 w-auto animate-preloader-logo mix-blend-multiply sm:h-40"
      />
      <span className="relative mt-8 block h-0.5 w-40 overflow-hidden rounded-full bg-mauve/40 sm:w-48">
        <span className="absolute inset-0 origin-left animate-preloader-line rounded-full bg-gradient-to-r from-mauve via-mauve-deep to-mauve" />
        <span className="absolute inset-y-0 left-0 w-1/3 animate-preloader-shine rounded-full bg-gradient-to-r from-transparent via-white/70 to-transparent" />
      </span>
      <p className="mt-6 animate-preloader-pulse text-[0.6rem] uppercase tracking-[0.45em] text-mauve-deep sm:text-[0.65rem]">
        DG Closet
      </p>
    </div>
  );
}
