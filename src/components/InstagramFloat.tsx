"use client";

import { usePathname } from "next/navigation";
import { INSTAGRAM } from "@/config/social";

/**
 * Floating Instagram shortcut on the side of every storefront page.
 * Opens the brand profile — on phones the Instagram app opens directly,
 * where the customer can tap "Message" and start a chat.
 * Hidden inside the admin dashboard and Sanity Studio.
 */
export default function InstagramFloat() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/studio")) return null;

  return (
    <a
      href={INSTAGRAM.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Message DG Closet on Instagram (${INSTAGRAM.handle})`}
      title={`Message us on Instagram · ${INSTAGRAM.handle}`}
      className="group fixed bottom-5 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-mauve-deep text-white shadow-soft transition-transform duration-300 hover:scale-105 hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:bottom-6 sm:right-6"
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="transition-transform duration-300 group-hover:scale-110"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    </a>
  );
}
