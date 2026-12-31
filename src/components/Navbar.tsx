"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";
import { useWishlist } from "@/lib/wishlist";

const links = [
  { href: "/", label: "Home" },
  { href: "/collections", label: "Collections", hasDropdown: true },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const collectionLinks = [
  { href: "/collections", label: "Women's Collection", note: null as string | null },
  { href: "/collections/mens", label: "Men's Collection", note: "Coming soon" },
];

function ChevronDown({ className = "" }: { className?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const { count } = useCart();
  const { slugs } = useWishlist();
  const wishlistCount = slugs.length;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setCollectionsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setCollectionsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const collectionsActive = pathname.startsWith("/collections");

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <div
        className={`mx-auto max-w-[1400px] rounded-full border-2 border-mauve-deep transition-all duration-300 ${
          scrolled || open
            ? "bg-ivory/90 shadow-soft backdrop-blur-md"
            : "bg-ivory/75 backdrop-blur-md"
        }`}
      >
        <div className="relative flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: primary nav (desktop) */}
          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-7">
              {links.map((link) => {
                if (link.hasDropdown) {
                  return (
                    <li key={link.href} className="relative">
                      <button
                        type="button"
                        aria-expanded={collectionsOpen}
                        onClick={() => setCollectionsOpen((v) => !v)}
                        className={`flex items-center gap-1.5 text-[0.78rem] font-medium uppercase tracking-[0.16em] transition-colors duration-200 ${
                          collectionsActive
                            ? "text-mauve-deep"
                            : "text-ink-soft hover:text-mauve-deep"
                        }`}
                      >
                        {link.label}
                        <ChevronDown
                          className={`transition-transform duration-200 ${collectionsOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                      <div
                        className={`absolute left-0 top-full z-20 pt-3 transition-all duration-200 ${
                          collectionsOpen
                            ? "visible translate-y-0 opacity-100"
                            : "invisible -translate-y-1 opacity-0"
                        }`}
                      >
                        <div className="w-60 rounded-3xl border border-mauve-deep bg-ivory/95 p-2 shadow-soft backdrop-blur-md">
                          {collectionLinks.map((c) => (
                            <Link
                              key={c.href}
                              href={c.href}
                              className="flex items-center justify-between gap-2 rounded-2xl px-4 py-3 text-[0.75rem] font-medium uppercase tracking-[0.14em] text-ink-soft transition-colors hover:bg-rose hover:text-mauve-deep"
                            >
                              {c.label}
                              {c.note && (
                                <span className="rounded-full bg-mauve/30 px-2 py-0.5 text-[0.6rem] tracking-[0.12em] text-mauve-deep">
                                  {c.note}
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </li>
                  );
                }
                const active =
                  link.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`text-[0.78rem] font-medium uppercase tracking-[0.16em] transition-colors duration-200 ${
                        active ? "text-mauve-deep" : "text-ink-soft hover:text-mauve-deep"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Mobile: hamburger left */}
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
            className="rounded-full p-2 text-ink transition-colors hover:bg-rose hover:text-mauve-deep lg:hidden"
          >
            {open ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            )}
          </button>

          {/* Center: logo */}
          <Link
            href="/"
            aria-label="DG Closet — home"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <span className="flex items-center rounded-full bg-gradient-to-br from-rose via-mauve/50 to-blush p-1.5 shadow-[0_8px_24px_-10px_rgba(139,95,119,0.55)] ring-1 ring-white/70">
              <Image
                src="/logo.png"
                alt="DG Closet"
                width={606}
                height={508}
                priority
                className="h-10 w-auto rounded-full object-contain mix-blend-multiply sm:h-11"
              />
            </span>
          </Link>

          {/* Right: track + icons */}
          <div className="flex items-center gap-3">
            <Link
              href="/track"
              className="hidden text-[0.75rem] font-medium uppercase tracking-[0.16em] text-ink-soft transition-colors hover:text-mauve-deep xl:inline"
            >
              Track order
            </Link>
            <div className="flex items-center gap-1">
              <Link
                href="/wishlist"
                aria-label={wishlistCount > 0 ? `Wishlist, ${wishlistCount} items` : "Wishlist"}
                className="relative rounded-full p-2 text-ink transition-colors hover:bg-rose hover:text-mauve-deep"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path
                    d="M12 20s-7-4.5-7-9.5A3.5 3.5 0 0 1 12 7a3.5 3.5 0 0 1 7 3.5C19 15.5 12 20 12 20Z"
                    strokeLinejoin="round"
                  />
                </svg>
                {wishlistCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-mauve-deep px-1 text-[10px] font-medium text-white">
                    {wishlistCount}
                  </span>
                )}
              </Link>
              <Link
                href="/cart"
                aria-label={count > 0 ? `Cart, ${count} items` : "Cart"}
                className="relative rounded-full p-2 text-ink transition-colors hover:bg-rose hover:text-mauve-deep"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path
                    d="M3 4h1.7a1 1 0 0 1 .98.8L6.1 6.5M6.1 6.5l1.7 8.3a1.6 1.6 0 0 0 1.57 1.3h7.6a1.6 1.6 0 0 0 1.56-1.24L20.4 8H6.1Z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="9.5" cy="19.5" r="1.3" />
                  <circle cx="16.5" cy="19.5" r="1.3" />
                </svg>
                {count > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-mauve-deep px-1 text-[10px] font-medium text-white">
                    {count}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        hidden={!open}
        className="mx-auto mt-2 max-w-[1400px] overflow-hidden rounded-3xl border border-mauve-deep bg-ivory/95 shadow-soft backdrop-blur-md lg:hidden"
      >
        <nav aria-label="Mobile">
          <ul className="px-5 py-3">
            {links.map((link) => {
              if (link.hasDropdown) {
                return (
                  <li key={link.href} className="border-b border-ink/5 py-1 last:border-b-0">
                    <Link
                      href={link.href}
                      className={`block py-3 text-sm uppercase tracking-[0.2em] transition-colors ${
                        collectionsActive ? "text-mauve-deep" : "text-ink-soft hover:text-mauve-deep"
                      }`}
                    >
                      {link.label}
                    </Link>
                    <ul className="mb-2 ml-3 border-l border-mauve/50 pl-4">
                      {collectionLinks.map((c) => (
                        <li key={c.href}>
                          <Link
                            href={c.href}
                            className="flex items-center justify-between gap-2 py-2.5 text-[0.78rem] uppercase tracking-[0.16em] text-ink-soft transition-colors hover:text-mauve-deep"
                          >
                            {c.label}
                            {c.note && (
                              <span className="rounded-full bg-mauve/30 px-2 py-0.5 text-[0.6rem] tracking-[0.1em] text-mauve-deep">
                                {c.note}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              }
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <li key={link.href} className="border-b border-ink/5 last:border-b-0">
                  <Link
                    href={link.href}
                    className={`block py-3.5 text-sm uppercase tracking-[0.2em] transition-colors ${
                      active ? "text-mauve-deep" : "text-ink-soft hover:text-mauve-deep"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
            <li className="border-t border-ink/10 pt-3">
              <Link href="/track" className="block py-2 text-sm uppercase tracking-[0.2em] text-ink-soft transition-colors hover:text-mauve-deep">
                Track order
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
