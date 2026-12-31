import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[62vh] max-w-[1400px] flex-col items-center justify-center px-5 py-24 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-4 font-serif text-4xl leading-tight text-ink sm:text-5xl">
        Page not found
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
        The page you are looking for does not exist, or it has moved. Nothing in
        your cart has been affected.
      </p>

      <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
        <Link href="/" className="btn-primary">
          Back to home
        </Link>
        <Link href="/collections" className="btn-outline">
          Browse collections
        </Link>
        <Link href="/track" className="link-underline text-ink">
          Track your order
        </Link>
      </div>

      <p className="mt-10 text-xs uppercase tracking-[0.25em] text-taupe">
        DG Closet · Premium feminine clothing
      </p>
    </div>
  );
}
