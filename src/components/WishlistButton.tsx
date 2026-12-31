"use client";

import { useWishlist } from "@/lib/wishlist";

export default function WishlistButton({
  slug,
  className = "",
  size = 18,
}: {
  slug: string;
  className?: string;
  size?: number;
}) {
  const { has, toggle, ready } = useWishlist();
  const saved = ready && has(slug);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      title={saved ? "Remove from wishlist" : "Add to wishlist"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(slug);
      }}
      className={`rounded-full bg-white/85 p-2.5 text-ink shadow-soft backdrop-blur-sm transition-colors hover:bg-white hover:text-mauve-deep ${
        saved ? "text-mauve-deep" : ""
      } ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={saved ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <path
          d="M12 20s-7-4.5-7-9.5A3.5 3.5 0 0 1 12 7a3.5 3.5 0 0 1 7 3.5C19 15.5 12 20 12 20Z"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
