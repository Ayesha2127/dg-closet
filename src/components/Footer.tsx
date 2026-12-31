import Link from "next/link";
import Image from "next/image";
import { getPublicStoreConfig } from "@/lib/server/public-data";
import { INSTAGRAM, INSTAGRAM_SECONDARY } from "@/config/social";

const shopLinks = [
  { href: "/collections", label: "Women's Collection" },
  { href: "/collections/mens", label: "Men's Collection (soon)" },
];

const helpLinks = [
  { href: "/track", label: "Track my order" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

const policyLinks = [
  { href: "/policies/shipping", label: "Shipping" },
  { href: "/policies/returns", label: "Returns" },
  { href: "/policies/privacy", label: "Privacy policy" },
  { href: "/policies/terms", label: "Terms of service" },
];

const instagramLinks = [
  { href: INSTAGRAM.url, label: INSTAGRAM.handle },
  { href: INSTAGRAM_SECONDARY.url, label: INSTAGRAM_SECONDARY.handle },
];

function InstagramIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default async function Footer() {
  const cfg = await getPublicStoreConfig();
  const contactEmail = cfg.contactEmail;

  return (
    <footer className="mx-3 mb-3 rounded-[1.75rem] bg-mauve sm:mx-4 sm:mb-4">
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Image
              src="/logo.png"
              alt="DG Closet"
              width={606}
              height={508}
              className="h-24 w-auto mix-blend-multiply"
            />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-chocolate">
              A feminine premium clothing brand. Refined, timeless pieces for the
              modern wardrobe.
            </p>
            <p className="mt-4 text-xs uppercase tracking-[0.2em] text-chocolate">
              Online payment only · No cash on delivery
            </p>

            <p className="mt-7 text-xs font-semibold uppercase tracking-[0.25em] text-ink">
              Follow us on Instagram
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {instagramLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-ivory/80 px-4 py-2 text-xs font-medium tracking-[0.08em] text-ink transition-colors hover:bg-ivory"
                >
                  <InstagramIcon />
                  {link.label}
                </a>
              ))}
            </div>
          </div>

          <nav aria-label="Shop">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-ink">
              Shop
            </p>
            <span className="mt-2 block h-px w-8 bg-mauve-deep" />
            <ul className="mt-4 space-y-2.5">
              {shopLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-chocolate transition-colors hover:text-ink"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Help">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-ink">
              Help
            </p>
            <span className="mt-2 block h-px w-8 bg-mauve-deep" />
            <ul className="mt-4 space-y-2.5">
              {helpLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-chocolate transition-colors hover:text-ink"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-ink">
              Policies
            </p>
            <span className="mt-2 block h-px w-8 bg-mauve-deep" />
            <ul className="mt-4 space-y-2.5">
              {policyLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-chocolate transition-colors hover:text-ink"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs leading-relaxed text-chocolate">
              {contactEmail ? (
                <>
                  Questions?{" "}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="underline transition-colors hover:text-ink"
                  >
                    {contactEmail}
                  </a>
                </>
              ) : (
                "Contact details pending client configuration."
              )}
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-chocolate/25 pt-6 text-xs text-chocolate sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} DG Closet. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p>Premium feminine clothing</p>
            <p>Developed by{" "}
              <a
                href="https://ayesha-dev-portfolio.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline transition-colors hover:text-ink"
              >
                Ayesha Waseem
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
