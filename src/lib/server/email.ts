import { newId } from "./admin";
import { readJson, updateJson, updateJsonDocuments } from "./store";
import { readStoreConfig } from "./store-config";
import * as templates from "./email-templates";

export type EmailEvent =
  | "order_received"
  | "payment_verified"
  | "payment_rejected"
  | "order_confirmed"
  | "order_dispatched"
  | "order_delivered"
  | "admin_new_order";

export type EmailLog = {
  id: string;
  dedupeKey: string;
  event: EmailEvent;
  recipient: string;
  subject: string;
  orderNumber: string | null;
  status: "pending" | "sent" | "dev_logged" | "failed";
  providerId: string | null;
  error: string | null;
  at: string;
  attempts?: number;
};

type EmailOutboxStatus =
  | "pending"
  | "processing"
  | "sent"
  | "dev_logged"
  | "failed"
  | "permanent_failed";

type EmailOutboxRecord = {
  id: string;
  dedupeKey: string;
  event: EmailEvent;
  to: string;
  subject: string;
  html: string;
  orderNumber: string | null;
  status: EmailOutboxStatus;
  attempts: number;
  nextAttemptAt: string;
  createdAt: string;
  updatedAt: string;
  providerId: string | null;
  lastError: string | null;
};

const EMAIL_LOG_FILE = "email-logs.json";
const EMAIL_OUTBOX_FILE = "email-outbox.json";
const MAX_ATTEMPTS = 3;
const PROCESSING_TIMEOUT_MS = 2 * 60_000;

function emailEnabled(): boolean {
  return process.env.EMAIL_ENABLED === "true" && Boolean(process.env.RESEND_API_KEY);
}

export function emailMode(): "live" | "dev" {
  return emailEnabled() ? "live" : "dev";
}

function logFromRecord(record: EmailOutboxRecord): EmailLog {
  return {
    id: record.id,
    dedupeKey: record.dedupeKey,
    event: record.event,
    recipient: record.to,
    subject: record.subject,
    orderNumber: record.orderNumber,
    status:
      record.status === "sent"
        ? "sent"
        : record.status === "dev_logged"
          ? "dev_logged"
          : record.status === "failed" || record.status === "permanent_failed"
            ? "failed"
            : "pending",
    providerId: record.providerId,
    error: record.lastError,
    at: record.updatedAt,
    attempts: record.attempts,
  };
}

async function claimEmail(input: {
  event: EmailEvent;
  to: string;
  subject: string;
  html: string;
  orderNumber?: string | null;
  dedupeKey: string;
}): Promise<{ record: EmailOutboxRecord; shouldSend: boolean }> {
  const now = new Date().toISOString();
  let claimed: { record: EmailOutboxRecord; shouldSend: boolean } | null = null;
  await updateJson<EmailOutboxRecord[]>(EMAIL_OUTBOX_FILE, [], (records) => {
    const index = records.findIndex((record) => record.dedupeKey === input.dedupeKey);
    if (index >= 0) {
      const existing = records[index];
      const processingRecent =
        existing.status === "processing" &&
        Date.now() - new Date(existing.updatedAt).getTime() < PROCESSING_TIMEOUT_MS;
      const waitingForRetry =
        existing.status === "failed" && new Date(existing.nextAttemptAt).getTime() > Date.now();
      if (
        existing.status === "sent" ||
        existing.status === "dev_logged" ||
        existing.status === "permanent_failed" ||
        processingRecent ||
        waitingForRetry
      ) {
        claimed = { record: existing, shouldSend: false };
        return records;
      }
      const updated: EmailOutboxRecord = {
        ...existing,
        status: "processing",
        attempts: existing.attempts + 1,
        updatedAt: now,
      };
      records[index] = updated;
      claimed = { record: updated, shouldSend: true };
      return records;
    }

    const record: EmailOutboxRecord = {
      id: newId(),
      dedupeKey: input.dedupeKey,
      event: input.event,
      to: input.to,
      subject: input.subject,
      html: input.html,
      orderNumber: input.orderNumber ?? null,
      status: "processing",
      attempts: 1,
      nextAttemptAt: now,
      createdAt: now,
      updatedAt: now,
      providerId: null,
      lastError: null,
    };
    records.push(record);
    claimed = { record, shouldSend: true };
    return records;
  });
  if (!claimed) throw new Error("Could not claim the email event.");
  return claimed;
}

async function deliverClaimedEmail(record: EmailOutboxRecord): Promise<EmailLog> {
  let status: EmailOutboxStatus = "dev_logged";
  let providerId: string | null = null;
  let error: string | null = null;

  if (emailEnabled()) {
    try {
      const replyTo = (await readStoreConfig()).contactEmail ?? undefined;
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [record.to],
          subject: record.subject,
          html: record.html,
          ...(replyTo ? { reply_to: replyTo } : {}),
        }),
      });
      const data = (await res.json()) as { id?: string; message?: string };
      if (!res.ok) throw new Error(data.message ?? `Resend ${res.status}`);
      status = "sent";
      providerId = data.id ?? null;
    } catch (err) {
      status = record.attempts >= MAX_ATTEMPTS ? "permanent_failed" : "failed";
      error = err instanceof Error ? err.message : "send failed";
    }
  }

  const now = new Date().toISOString();
  const backoffMs = Math.min(60 * 60_000, 60_000 * 2 ** Math.max(0, record.attempts - 1));
  const updatedRecord: EmailOutboxRecord = {
    ...record,
    status,
    providerId,
    lastError: error,
    updatedAt: now,
    nextAttemptAt:
      status === "failed" ? new Date(Date.now() + backoffMs).toISOString() : now,
  };
  const log: EmailLog = {
    id: record.id,
    dedupeKey: record.dedupeKey,
    event: record.event,
    recipient: record.to,
    subject: record.subject,
    orderNumber: record.orderNumber,
    status:
      status === "sent"
        ? "sent"
        : status === "dev_logged"
          ? "dev_logged"
          : "failed",
    providerId,
    error,
    at: now,
    attempts: record.attempts,
  };

  await updateJsonDocuments<{
    "email-logs": EmailLog[];
    "email-outbox": EmailOutboxRecord[];
  }>(
    [EMAIL_LOG_FILE, EMAIL_OUTBOX_FILE],
    { "email-logs": [], "email-outbox": [] },
    (documents) => {
      const logIndex = documents["email-logs"].findIndex((entry) => entry.dedupeKey === log.dedupeKey);
      if (logIndex >= 0) documents["email-logs"][logIndex] = log;
      else documents["email-logs"].push(log);
      documents["email-logs"] = documents["email-logs"].slice(-1000);

      const outboxIndex = documents["email-outbox"].findIndex(
        (entry) => entry.dedupeKey === updatedRecord.dedupeKey,
      );
      if (outboxIndex >= 0) documents["email-outbox"][outboxIndex] = updatedRecord;
      else documents["email-outbox"].push(updatedRecord);
      return documents;
    },
  );

  return log;
}

export async function sendEmail(input: {
  event: EmailEvent;
  to: string;
  subject: string;
  html: string;
  orderNumber?: string | null;
  dedupeKey: string;
}): Promise<EmailLog> {
  const claim = await claimEmail(input);
  if (!claim.shouldSend) return logFromRecord(claim.record);
  return deliverClaimedEmail(claim.record);
}

export async function processPendingEmails(limit = 10): Promise<void> {
  const outbox = await readJson<EmailOutboxRecord[]>(EMAIL_OUTBOX_FILE, []);
  const now = Date.now();
  const pending = outbox
    .filter(
      (record) =>
        record.status === "pending" ||
        (record.status === "failed" &&
          record.attempts < MAX_ATTEMPTS &&
          new Date(record.nextAttemptAt).getTime() <= now),
    )
    .slice(0, limit);

  for (const record of pending) {
    try {
      await sendEmail({
        event: record.event,
        to: record.to,
        subject: record.subject,
        html: record.html,
        orderNumber: record.orderNumber,
        dedupeKey: record.dedupeKey,
      });
    } catch (err) {
      console.error("Pending email retry failed:", err);
    }
  }
}

export async function listEmailLogs(limit = 100): Promise<EmailLog[]> {
  const logs = await readJson<EmailLog[]>(EMAIL_LOG_FILE, []);
  return logs.slice(-limit).reverse();
}

export const subjects = {
  order_received: (n: string) => `Order received — ${n}`,
  payment_verified: (n: string) => `Payment verified — ${n}`,
  payment_rejected: (n: string) => `Payment needs attention — ${n}`,
  order_confirmed: (n: string) => `Order confirmed — ${n}`,
  order_dispatched: (n: string) => `Your order has been dispatched — ${n}`,
  order_delivered: (n: string) => `Order delivered — ${n}`,
  admin_new_order: (n: string) => `New order — ${n}`,
};

export { templates };
