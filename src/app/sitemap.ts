import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

/**
 * Public sitemap — static pages, collections and published products.
 * Admin, studio, cart, checkout, wishlist and API routes are excluded.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = getCatalog();
  const [products, collections] = await Promise.all([
    catalog.listProducts(),
    catalog.listCollections(),
  ]);

  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { path: "/", priority: 1, changeFrequency: "daily" },
    { path: "/collections", priority: 0.9, changeFrequency: "daily" },
    { path: "/collections/mens", priority: 0.6, changeFrequency: "weekly" },
    { path: "/about", priority: 0.6, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
    { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
    { path: "/track", priority: 0.5, changeFrequency: "monthly" },
    { path: "/policies/shipping", priority: 0.4, changeFrequency: "monthly" },
    { path: "/policies/returns", priority: 0.4, changeFrequency: "monthly" },
    { path: "/policies/privacy", priority: 0.4, changeFrequency: "monthly" },
    { path: "/policies/terms", priority: 0.4, changeFrequency: "monthly" },
  ].map((entry) => ({
    url: siteUrl(entry.path),
    lastModified: now,
    changeFrequency: entry.changeFrequency as MetadataRoute.Sitemap[number]["changeFrequency"],
    priority: entry.priority,
  }));

  const collectionPages: MetadataRoute.Sitemap = collections.map((c) => ({
    url: siteUrl(`/collections?collection=${encodeURIComponent(c.slug)}`),
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const productPages: MetadataRoute.Sitemap = products.map((p) => ({
    url: siteUrl(`/products/${encodeURIComponent(p.slug)}`),
    lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticPages, ...collectionPages, ...productPages];
}
