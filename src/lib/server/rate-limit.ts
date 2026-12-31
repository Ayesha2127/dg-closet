import { dbEnabled, updateDocument } from "./db";

type Bucket = number[];

const DOC_KEY = "rate-limits.json";
const MAX_KEYS = 500;
const memory = new Map<string, Bucket>();

export type RateLimitResult = {
  limited: boolean;
  degraded: boolean;
  unavailable: boolean;
  mode: "distributed" | "memory" | "unavailable";
};

type RateLimitOptions = {
  failClosed?: boolean;
};

function limitedMemory(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (memory.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    memory.set(key, hits);
    return true;
  }
  hits.push(now);
  memory.set(key, hits);
  if (memory.size > MAX_KEYS) {
    for (const [k, v] of memory) {
      if (v.every((t) => now - t >= windowMs)) memory.delete(k);
    }
  }
  return false;
}

export async function rateLimitDetailed(
  key: string,
  max: number,
  windowMs: number,
  options: RateLimitOptions = {},
): Promise<RateLimitResult> {
  if (dbEnabled()) {
    try {
      let blocked = false;
      await updateDocument<Record<string, Bucket>>(DOC_KEY, {}, (all) => {
        const now = Date.now();
        const hits = (all[key] ?? []).filter((t) => now - t < windowMs);
        if (hits.length >= max) {
          blocked = true;
          return all;
        }
        hits.push(now);
        all[key] = hits;
        for (const k of Object.keys(all)) {
          const kept = (all[k] ?? []).filter((t) => now - t < windowMs);
          if (kept.length === 0) delete all[k];
          else all[k] = kept;
        }
        return all;
      });
      return { limited: blocked, degraded: false, unavailable: false, mode: "distributed" };
    } catch (err) {
      console.error("rate-limit store unavailable:", err);
      if (options.failClosed) {
        return { limited: false, degraded: false, unavailable: true, mode: "unavailable" };
      }
      console.warn(
        "Distributed rate limiting is unavailable; using process-local memory. Distributed protection is not active.",
      );
      return {
        limited: limitedMemory(key, max, windowMs),
        degraded: true,
        unavailable: false,
        mode: "memory",
      };
    }
  }

  return {
    limited: limitedMemory(key, max, windowMs),
    degraded: false,
    unavailable: false,
    mode: "memory",
  };
}

export async function rateLimit(
  key: string,
  max: number,
  windowMs: number,
): Promise<boolean> {
  const result = await rateLimitDetailed(key, max, windowMs);
  return result.limited;
}
