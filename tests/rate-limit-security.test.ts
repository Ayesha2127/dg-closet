import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/db", () => ({
  dbEnabled: () => true,
  updateDocument: async () => {
    throw new Error("database unavailable");
  },
}));

import { rateLimitDetailed } from "@/lib/server/rate-limit";

describe("rate-limit storage failure handling", () => {
  it("fails closed for security-sensitive callers when requested", async () => {
    const result = await rateLimitDetailed("activation:test", 5, 60_000, { failClosed: true });
    expect(result).toEqual({
      limited: false,
      degraded: false,
      unavailable: true,
      mode: "unavailable",
    });
  });

  it("marks process-memory fallback as degraded instead of claiming distributed protection", async () => {
    const first = await rateLimitDetailed("order:test", 1, 60_000);
    expect(first).toEqual({
      limited: false,
      degraded: true,
      unavailable: false,
      mode: "memory",
    });
    const second = await rateLimitDetailed("order:test", 1, 60_000);
    expect(second.limited).toBe(true);
    expect(second.degraded).toBe(true);
    expect(second.mode).toBe("memory");
  });
});
