import type { PublicAdminUser } from "@/lib/permissions";

export type OrderPendingEvent = {
  type: "order_created" | "payment_decision" | "status_change";
  actor?: PublicAdminUser;
  outcome?: "verified" | "rejected";
  status?: string;
  note?: string;
  queuedAt: string;
};
