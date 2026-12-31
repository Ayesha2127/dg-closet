import crypto from "crypto";
import { isIP } from "node:net";

function normaliseIp(value: string | null | undefined): string | null {
  if (!value) return null;
  let candidate = value.trim().replace(/^"|"$/g, "");
  if (candidate.startsWith("[")) {
    const match = candidate.match(/^\[([^\]]+)\](?::\d+)?$/);
    if (match) candidate = match[1];
  } else if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(candidate)) {
    candidate = candidate.slice(0, candidate.lastIndexOf(":"));
  }
  return isIP(candidate) ? candidate : null;
}

export function getTrustedClientIp(request: Request): string | null {
  const trustProxy = process.env.TRUST_PROXY?.trim().toLowerCase();
  if (trustProxy !== "true" && trustProxy !== "vercel") return null;

  if (trustProxy === "vercel") {
    return (
      normaliseIp(request.headers.get("x-vercel-forwarded-for")) ??
      normaliseIp(request.headers.get("x-real-ip"))
    );
  }

  const configuredHeader = process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
  if (configuredHeader) {
    return normaliseIp(request.headers.get(configuredHeader)?.split(",")[0]);
  }

  const configuredHops = Number(process.env.TRUSTED_PROXY_HOPS ?? "1");
  if (!Number.isInteger(configuredHops) || configuredHops < 1 || configuredHops > 5) {
    return null;
  }

  const forwarded = request.headers.get("x-forwarded-for");
  if (!forwarded) return null;
  const addresses = forwarded
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const index = addresses.length - configuredHops;
  if (index < 0 || index >= addresses.length) return null;
  return normaliseIp(addresses[index]);
}

export function getClientRateLimitKey(request: Request, scope: string): string {
  const trustedIp = getTrustedClientIp(request);
  if (trustedIp) return `${scope}:ip:${trustedIp}`;
  const fingerprint = crypto
    .createHash("sha256")
    .update(
      [
        request.headers.get("user-agent") ?? "",
        request.headers.get("accept-language") ?? "",
      ].join("|"),
    )
    .digest("hex")
    .slice(0, 20);
  return `${scope}:request:${fingerprint}`;
}
