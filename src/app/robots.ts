import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/studio", "/api/", "/order/", "/cart", "/checkout", "/wishlist"],
      },
    ],
    sitemap: siteUrl("/sitemap.xml"),
  };
}
