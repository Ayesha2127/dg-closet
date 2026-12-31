"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { BankDetails, StoreConfig } from "@/config/store";
import { DEFAULT_DELIVERY_CHARGES } from "@/config/delivery";
import PasswordInput from "@/components/admin/PasswordInput";
import { useToast } from "@/components/Toast";

type Props = { config: StoreConfig };

export default function StoreSettingsForm({ config }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [karachiCharge, setKarachiCharge] = useState(
    String(config.deliveryCharges.karachi),
  );
  const [outsideCharge, setOutsideCharge] = useState(
    String(config.deliveryCharges.outsideKarachi),
  );
  const [contactEmail, setContactEmail] = useState(config.contactEmail ?? "");
  const [bank, setBank] = useState<BankDetails>(config.bank);
  const [confirmKey, setConfirmKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setBankField = (field: keyof BankDetails, value: string) =>
    setBank((b) => ({ ...b, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (!confirmKey.trim()) {
      setError("Re-enter the activation key to confirm this change.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmKey,
          deliveryCharges: {
            karachi: Number(karachiCharge),
            outsideKarachi: Number(outsideCharge),
          },
          contactEmail,
          bank,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save settings.");
        return;
      }
      setConfirmKey("");
      toast.success("Settings saved.");
      router.refresh();
    } catch {
      setError("Network error — settings were not saved.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="bankName"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink"
          >
            Bank name
          </label>
          <input
            id="bankName"
            className="input-field"
            value={bank.bankName}
            onChange={(e) => setBankField("bankName", e.target.value)}
            placeholder="e.g. HBL, Meezan, UBL"
          />
        </div>
        <div>
          <label
            htmlFor="accountTitle"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink"
          >
            Account title
          </label>
          <input
            id="accountTitle"
            className="input-field"
            value={bank.accountTitle}
            onChange={(e) => setBankField("accountTitle", e.target.value)}
            autoComplete="off"
          />
        </div>
        <div>
          <label
            htmlFor="accountNumber"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink"
          >
            Account / IBAN number
          </label>
          <input
            id="accountNumber"
            className="input-field font-mono"
            value={bank.accountNumber}
            onChange={(e) => setBankField("accountNumber", e.target.value)}
            autoComplete="off"
          />
        </div>
        <div>
          <label
            htmlFor="iban"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink"
          >
            IBAN <span className="font-normal text-taupe">(optional)</span>
          </label>
          <input
            id="iban"
            className="input-field font-mono"
            value={bank.iban}
            onChange={(e) => setBankField("iban", e.target.value)}
            placeholder="PK00 ABCD 0000 0000 0000 0000"
            autoComplete="off"
          />
        </div>
        <div>
          <label
            htmlFor="deliveryKarachi"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink"
          >
            Delivery charge · Karachi (PKR)
          </label>
          <input
            id="deliveryKarachi"
            type="number"
            min={0}
            step={1}
            className="input-field"
            value={karachiCharge}
            onChange={(e) => setKarachiCharge(e.target.value)}
            placeholder={String(DEFAULT_DELIVERY_CHARGES.karachi)}
          />
        </div>
        <div>
          <label
            htmlFor="deliveryOutside"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink"
          >
            Delivery charge · outside Karachi (PKR)
          </label>
          <input
            id="deliveryOutside"
            type="number"
            min={0}
            step={1}
            className="input-field"
            value={outsideCharge}
            onChange={(e) => setOutsideCharge(e.target.value)}
            placeholder={String(DEFAULT_DELIVERY_CHARGES.outsideKarachi)}
          />
        </div>
        <div>
          <label
            htmlFor="contactEmail"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink"
          >
            Contact email
          </label>
          <input
            id="contactEmail"
            type="email"
            className="input-field"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="orders@dgcloset.com"
          />
        </div>
      </div>

      <div className="rounded-sm border border-mauve/50 bg-rose/40 p-4">
        <label
          htmlFor="confirmKey"
          className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink"
        >
          Activation key to confirm <span className="text-mauve-deep">*</span>
        </label>
        <PasswordInput
          id="confirmKey"
          value={confirmKey}
          onChange={setConfirmKey}
          placeholder="Re-enter the shared access key"
        />
      </div>

      {error && (
        <p aria-live="assertive" className="text-sm text-[#a4433f]">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary disabled:opacity-50">
        {busy ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
