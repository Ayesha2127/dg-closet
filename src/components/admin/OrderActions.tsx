"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";

type Courier = { name: string | null; trackingNumber: string | null; trackingUrl: string | null };
type Status =
  | "payment_pending_verification"
  | "payment_rejected"
  | "payment_verified"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "cancelled";

const NEXT_OPTIONS: Record<Status, Status[]> = {
  payment_pending_verification: ["payment_verified", "payment_rejected", "cancelled"],
  payment_rejected: ["payment_verified", "cancelled"],
  payment_verified: ["confirmed", "cancelled"],
  confirmed: ["dispatched", "cancelled"],
  dispatched: ["delivered"],
  delivered: [],
  cancelled: [],
};

const LABELS: Record<Status, string> = {
  payment_pending_verification: "Payment pending verification",
  payment_rejected: "Payment rejected",
  payment_verified: "Payment verified",
  confirmed: "Confirmed",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function OrderActions({
  orderNumber,
  status,
  canVerify,
  canUpdate,
  courier,
}: {
  orderNumber: string;
  status: Status;
  canVerify: boolean;
  canUpdate: boolean;
  courier: Courier;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const [note, setNote] = useState("");
  const [nextStatus, setNextStatus] = useState<Status | "">("");
  const [cName, setCName] = useState(courier.name ?? "");
  const [cTrack, setCTrack] = useState(courier.trackingNumber ?? "");
  const [cUrl, setCUrl] = useState(courier.trackingUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const patch = async (
    body: Record<string, unknown>,
    successMessage?: string,
  ) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderNumber}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Update failed.");
        return;
      }
      setNote("");
      setNextStatus("");
      router.refresh();
      if (successMessage) toast.success(successMessage);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  };

  const paymentDecisionAvailable =
    (status === "payment_pending_verification" || status === "payment_rejected") &&
    canVerify;
  const options = NEXT_OPTIONS[status].filter(
    (s) =>
      s !== "payment_verified" &&
      s !== "payment_rejected" &&
      canUpdate,
  );

  return (
    <div className="space-y-5">
      {paymentDecisionAvailable && (
        <div className="rounded-sm border border-mauve/60 bg-rose/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
            Payment verification
          </p>
          <p className="mt-1.5 text-sm text-ink-soft">
            {status === "payment_rejected"
              ? "This payment was rejected. You can verify it if the proof has now been confirmed."
              : "Review the uploaded payment proof above, then verify or reject."}
          </p>
          <label htmlFor="verify-note" className="sr-only">Note</label>
          <input
            id="verify-note"
            className="input-field mt-3"
            placeholder="Note (optional) — e.g. amount matched"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const ok = await confirm({
                  title: "Verify this payment?",
                  message:
                    "The payment will be marked verified. You can then confirm the order for fulfilment.",
                  confirmLabel: "Verify payment",
                });
                if (ok) {
                  await patch(
                    { action: "verify_payment", note },
                    "Payment verified — customer notified",
                  );
                }
              }}
              className="btn-primary disabled:opacity-50"
            >
              Verify payment
            </button>
            {status === "payment_pending_verification" && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await confirm({
                    title: "Reject this payment?",
                    message:
                      "The customer will be emailed that the payment needs attention. You can still verify it later if the proof turns out to be valid.",
                    confirmLabel: "Reject payment",
                    destructive: true,
                  });
                  if (ok) {
                    await patch(
                      { action: "reject_payment", note },
                      "Payment rejected — customer notified",
                    );
                  }
                }}
                className="btn-outline disabled:opacity-50"
              >
                Reject payment
              </button>
            )}
          </div>
        </div>
      )}

      {options.length > 0 && canUpdate && (
        <div className="rounded-sm border border-ink/10 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
            Update fulfilment status
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="next-status" className="mb-1.5 block text-xs text-taupe">
                New status
              </label>
              <select
                id="next-status"
                className="input-field w-auto"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as Status | "")}
              >
                <option value="">Select…</option>
                {options.map((s) => (
                  <option key={s} value={s}>
                    {LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={busy || !nextStatus}
              onClick={async () => {
                if (!nextStatus) return;
                const cancelling = nextStatus === "cancelled";
                const ok = await confirm({
                  title: `Move this order to “${LABELS[nextStatus]}”?`,
                  message: cancelling
                    ? "Cancelling is final for the customer — the status change is recorded and any applicable email is sent."
                    : "The status change is saved to the order history and the customer is emailed where applicable.",
                  confirmLabel: "Apply status",
                  destructive: cancelling,
                });
                if (ok) {
                  await patch(
                    {
                      action: "set_status",
                      status: nextStatus,
                      note,
                      courier: { name: cName, trackingNumber: cTrack, trackingUrl: cUrl },
                    },
                    `Order marked as ${LABELS[nextStatus]}`,
                  );
                }
              }}
              className="btn-primary disabled:opacity-50"
            >
              Apply
            </button>
          </div>

          {nextStatus === "dispatched" && (
            <div className="mt-4 grid gap-3 border-t border-ink/10 pt-4 sm:grid-cols-3">
              <div>
                <label htmlFor="c-name" className="mb-1.5 block text-xs text-taupe">
                  Courier name *
                </label>
                <input id="c-name" className="input-field" value={cName} onChange={(e) => setCName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="c-track" className="mb-1.5 block text-xs text-taupe">
                  Tracking number *
                </label>
                <input id="c-track" className="input-field" value={cTrack} onChange={(e) => setCTrack(e.target.value)} />
              </div>
              <div>
                <label htmlFor="c-url" className="mb-1.5 block text-xs text-taupe">
                  Tracking URL
                </label>
                <input id="c-url" className="input-field" value={cUrl} onChange={(e) => setCUrl(e.target.value)} />
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <p aria-live="assertive" className="rounded-sm border border-[#a4433f]/30 bg-[#a4433f]/5 p-3 text-sm text-[#a4433f]">
          {error}
        </p>
      )}
    </div>
  );
}
