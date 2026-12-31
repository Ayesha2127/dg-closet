import { newId, type PublicAdminUser } from "./admin";
import { readJson, updateJson } from "./store";

export type AuditEntry = {
  id: string;
  at: string;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  target: string | null;
  meta: Record<string, unknown>;
};

const AUDIT_FILE = "audit.json";
const MAX_ENTRIES = 5000;
const SENSITIVE_KEY = /password|token|secret|activationkey|accountnumber|iban|bank/i;

function sanitizeMeta(meta: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (SENSITIVE_KEY.test(key)) continue;
    if (typeof value === "string") result[key] = value.slice(0, 500);
    else if (value && typeof value === "object") result[key] = sanitizeMeta(value as Record<string, unknown>);
    else result[key] = value;
  }
  return result;
}

export async function appendAudit(entry: {
  actor: PublicAdminUser | null;
  action: string;
  target?: string | null;
  meta?: Record<string, unknown>;
}): Promise<void> {
  await updateJson<AuditEntry[]>(AUDIT_FILE, [], (list) => {
    list.push({
      id: newId(),
      at: new Date().toISOString(),
      actorId: entry.actor?.id ?? null,
      actorEmail: entry.actor?.email ?? null,
      action: entry.action,
      target: entry.target ?? null,
      meta: sanitizeMeta(entry.meta ?? {}),
    });
    return list.slice(-MAX_ENTRIES);
  });
}

export async function listAudit(limit = 200): Promise<AuditEntry[]> {
  const list = await readJson<AuditEntry[]>(AUDIT_FILE, []);
  return list.slice(-limit).reverse();
}
