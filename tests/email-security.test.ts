import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import * as templates from "@/lib/server/email-templates";
import { listEmailLogs, processPendingEmails, sendEmail } from "@/lib/server/email";

function clearEmailData() {
  for (const file of ["email-logs.json", "email-outbox.json"]) {
    fs.rmSync(path.join(process.cwd(), "data", file), { force: true });
  }
}

describe("email security and reliability", () => {
  beforeEach(clearEmailData);

  it("escapes untrusted HTML and omits unsafe links", () => {
    const html = templates.orderReceived({
      customerName: '<img src=x onerror="alert(1)">',
      email: "customer@example.com",
      orderNumber: "DG-20261230-1234",
      orderDate: "30/12/2026",
      items: ['Qurbat <script>alert(1)</script>', "M, Dark Green × 1"],
      total: "PKR 20,000",
      trackingUrl: "javascript:alert(1)",
    });
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).not.toContain("javascript:alert(1)");
  });

  it("escapes rejection notes and courier values", () => {
    const rejected = templates.paymentRejected("DG-20261230-1234", "</td><script>alert(1)</script>");
    expect(rejected).not.toContain("<script>alert(1)</script>");
    expect(rejected).toContain("&lt;/td&gt;");
    const dispatched = templates.orderDispatched(
      "DG-20261230-1234",
      "<b>Courier</b>",
      "12345",
      "javascript:alert(1)",
    );
    expect(dispatched).not.toContain("<b>Courier</b>");
    expect(dispatched).not.toContain("javascript:alert(1)");
  });

  it("deduplicates concurrent sends with the same dedupe key", async () => {
    const input = {
      event: "order_received" as const,
      to: "customer@example.com",
      subject: "Order received",
      html: "<p>Safe</p>",
      orderNumber: "DG-20261230-1234",
      dedupeKey: "DG-20261230-1234:order_received",
    };
    const results = await Promise.all([sendEmail(input), sendEmail(input)]);
    expect(new Set(results.map((r) => r.id)).size).toBe(1);
    expect(await listEmailLogs()).toHaveLength(1);
  });

  it("persists the dedupe key beyond the visible email log", async () => {
    const input = {
      event: "order_received" as const,
      to: "customer@example.com",
      subject: "Order received",
      html: "<p>Safe</p>",
      orderNumber: "DG-20261230-1234",
      dedupeKey: "DG-20261230-1234:order_received",
    };
    const first = await sendEmail(input);
    fs.writeFileSync(path.join(process.cwd(), "data", "email-logs.json"), "[]");
    const second = await sendEmail(input);
    expect(second.id).toBe(first.id);
    expect(await listEmailLogs()).toHaveLength(0);
  });

  it("processes a previously failed outbox event when retried", async () => {
    const input = {
      event: "order_received" as const,
      to: "customer@example.com",
      subject: "Order received",
      html: "<p>Safe</p>",
      orderNumber: "DG-20261230-1234",
      dedupeKey: "DG-20261230-1234:retry-test",
    };
    await sendEmail(input);
    const outboxPath = path.join(process.cwd(), "data", "email-outbox.json");
    const outbox = JSON.parse(fs.readFileSync(outboxPath, "utf8")) as Array<Record<string, unknown>>;
    outbox[0] = {
      ...outbox[0],
      status: "failed",
      attempts: 1,
      nextAttemptAt: new Date(Date.now() - 1000).toISOString(),
      lastError: "temporary failure",
    };
    fs.writeFileSync(outboxPath, JSON.stringify(outbox, null, 2));
    await processPendingEmails();
    const logs = await listEmailLogs();
    expect(logs[0].status).toBe("dev_logged");
  });
});
