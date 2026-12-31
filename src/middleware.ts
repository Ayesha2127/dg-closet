import { NextResponse, type NextRequest } from "next/server";

/**
 * CSRF defence-in-depth for the JSON API.
 *
 * Session cookies are SameSite=Lax (so cross-site POSTs never carry them),
 * but we additionally authenticate the *request itself* for every
 * state-changing method. Browsers always send an identifying header on
 * cross-origin-capable requests, so we accept a request only when one of
 * these proves it is same-origin:
 *   1. `Origin` header matching the site's own host
 *   2. no `Origin`, but a same-host `Referer`
 *   3. no `Origin`/`Referer`, but `Sec-Fetch-Site: same-origin` or `none`
 * Requests that cannot prove same-origin are rejected — a missing Origin
 * is no longer silently trusted.
 */

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function blocked(): NextResponse {
  return NextResponse.json(
    { error: "Cross-origin request blocked." },
    { status: 403 },
  );
}

function hostMatches(urlValue: string, host: string): boolean {
  try {
    return new URL(urlValue).host === host;
  } catch {
    return false;
  }
}

export function middleware(request: NextRequest) {
  const isStudio = request.nextUrl.pathname === "/studio" || request.nextUrl.pathname.startsWith("/studio/");
  if (isStudio) {
    return new NextResponse("Not found", { status: 404 });
  }

  if (SAFE_METHODS.has(request.method)) return NextResponse.next();

  const host = request.headers.get("host");
  const origin = request.headers.get("origin");

  if (origin) {
    // "null" comes from sandboxed frames — never a legitimate storefront call.
    if (origin === "null") return blocked();
    if (!host || !hostMatches(origin, host)) return blocked();
    return NextResponse.next();
  }

  // No Origin: same-origin form posts and older clients send Referer instead.
  const referer = request.headers.get("referer");
  if (referer) {
    if (!host || !hostMatches(referer, host)) return blocked();
    return NextResponse.next();
  }

  // Neither header: only trust modern fetch metadata, which is a forbidden
  // request header clients cannot spoof. "none" covers user-initiated
  // navigations; "same-origin" covers scripted same-origin calls.
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "same-origin" || secFetchSite === "none") {
    return NextResponse.next();
  }

  return blocked();
}

export const config = {
  matcher: ["/api/:path*", "/studio/:path*"],
};
