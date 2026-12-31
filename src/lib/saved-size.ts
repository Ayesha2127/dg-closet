"use client";

/**
 * Remembered size per product slug, stored in localStorage so the size
 * chips pre-select the shopper's last choice on their next visit.
 */

const STORAGE_KEY = "dg_saved_sizes";

type SizeMap = Record<string, string>;

function read(): SizeMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const out: SizeMap = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === "string") out[k] = v;
      }
      return out;
    }
  } catch {
    // corrupted storage — treat as empty
  }
  return {};
}

function write(map: SizeMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // storage unavailable — in-session only
  }
}

export function getSavedSize(slug: string): string | null {
  if (typeof window === "undefined") return null;
  return read()[slug] ?? null;
}

export function setSavedSize(slug: string, size: string): void {
  const map = read();
  map[slug] = size;
  write(map);
}

export function clearSavedSize(slug: string): void {
  const map = read();
  if (!(slug in map)) return;
  delete map[slug];
  write(map);
}
