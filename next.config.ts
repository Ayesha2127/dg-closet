import path from "path";
import { fileURLToPath } from "url";
import type { NextConfig } from "next";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const isProduction = process.env.NODE_ENV === "production";

/**
 * Supabase Storage host allow-list for next/image.
 * Only added when SUPABASE_STORAGE_URL is configured (see .env.example);
 * without it the storefront keeps serving local/public images as before.
 */
function storageRemotePattern(): NextConfig["images"] {
  const base = process.env.SUPABASE_STORAGE_URL?.trim();
  if (!base) return {};
  try {
    const url = new URL(base);
    return {
      remotePatterns: [
        {
          protocol: url.protocol === "http:" ? "http" : "https",
          hostname: url.hostname,
          pathname: "/storage/v1/object/**",
        },
      ],
    };
  } catch {
    console.warn("[next.config] SUPABASE_STORAGE_URL is not a valid URL — ignoring.");
    return {};
  }
}

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  // Do not advertise the framework in response headers.
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    ...storageRemotePattern(),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Content-Security-Policy-Report-Only",
            value: [
              "default-src 'self'",
              "base-uri 'self'",
              "object-src 'none'",
              "frame-ancestors 'self'",
              "img-src 'self' data: blob: https://*.supabase.co",
              "media-src 'self' blob: https://*.supabase.co",
              "font-src 'self' data:",
              "style-src 'self' 'unsafe-inline'",
              `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"}`,
              "connect-src 'self' https://*.supabase.co https://api.resend.com https://*.sanity.io https://*.apicdn.sanity.io wss://*.sanity.io",
              "worker-src 'self' blob:",
              "manifest-src 'self'",
              "form-action 'self'",
            ].join("; "),
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          // HTTPS only — applied on production builds.
          ...(isProduction
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
