/** Shared SEO helpers — absolute URLs for sitemap, robots and structured data. */

export const SITE_NAME = "DG Closet";

function configuredBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.toString().replace(/\/+$/, "");
      }
    } catch {
      // Fall back to the local development URL when the configured value is invalid.
    }
  }
  return "http://localhost:3000";
}

export function siteMetadataBase(): URL {
  return new URL(configuredBaseUrl());
}

export function siteUrl(path = ""): string {
  const base = configuredBaseUrl();
  if (!path) return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function absoluteMediaUrl(src: string): string {
  if (!src) return "";
  if (/^https?:\/\//i.test(src)) return src;
  return siteUrl(src.startsWith("/") ? src : `/${src}`);
}

export function metaDescription(text: string, max = 155): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max - 1).trimEnd()}…`;
}

export function serialiseJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
