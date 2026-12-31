"use client";

import Link from "next/link";

/**
 * Route-level error boundary. Shows a safe, branded message — the raw error
 * is only surfaced in development so production never leaks internals.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isDev = process.env.NODE_ENV === "development";

  return (
    <div className="mx-auto flex min-h-[62vh] max-w-[1400px] flex-col items-center justify-center px-5 py-24 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-4 font-serif text-4xl leading-tight text-ink sm:text-5xl">
        We hit a snag
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
        Please try again — if it keeps happening, contact us and we will sort
        it out. Your cart and order information are safe.
      </p>

      <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/" className="btn-outline">
          Back to home
        </Link>
        <Link href="/collections" className="link-underline text-ink">
          Browse collections
        </Link>
      </div>

      {isDev && error?.message && (
        <p className="mt-10 max-w-lg rounded-sm border border-[#a4433f]/30 bg-[#a4433f]/5 p-4 text-left font-mono text-xs text-[#a4433f]">
          {error.message}
          {error.digest ? ` (digest: ${error.digest})` : ""}
        </p>
      )}
      {!isDev && error?.digest && (
        <p className="mt-10 text-xs text-taupe">Reference: {error.digest}</p>
      )}
    </div>
  );
}
