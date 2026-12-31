import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import {
  addSubscription,
  removeSubscription,
  subscriptionCount,
} from "@/lib/server/push";

describe("push subscription ownership", () => {
  beforeEach(() => {
    fs.rmSync(path.join(process.cwd(), "data", "push.json"), { force: true });
  });

  it("binds subscriptions to the correct user and session", async () => {
    await addSubscription(
      { endpoint: "https://push.example/device-a", keys: { p256dh: "key-a", auth: "auth-a" } },
      { userId: "user-a", sessionId: "session-a" },
    );
    expect(await subscriptionCount("user-a", "session-a")).toBe(1);
    expect(await subscriptionCount("user-a", "session-b")).toBe(0);
    expect(await subscriptionCount("user-b", "session-a")).toBe(0);
  });

  it("prevents one user from deleting another user's subscription", async () => {
    await addSubscription(
      { endpoint: "https://push.example/device-a", keys: { p256dh: "key-a", auth: "auth-a" } },
      { userId: "user-a", sessionId: "session-a" },
    );
    expect(
      await removeSubscription("https://push.example/device-a", {
        userId: "user-b",
        sessionId: "session-b",
      }),
    ).toBe(false);
    expect(await subscriptionCount("user-a", "session-a")).toBe(1);
    expect(
      await removeSubscription("https://push.example/device-a", {
        userId: "user-a",
        sessionId: "session-a",
      }),
    ).toBe(true);
    expect(await subscriptionCount("user-a", "session-a")).toBe(0);
  });
});
