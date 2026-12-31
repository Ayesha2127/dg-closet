"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";

/**
 * Destructive product action — always goes through the shared confirm
 * dialog so a product can never be deleted by a stray click.
 */
export default function ProductDeleteButton({
  slug,
  name,
}: {
  slug: string;
  name: string;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    const ok = await confirm({
      title: `Delete “${name}”?`,
      message:
        "The product disappears from the shop, search and sitemap immediately. Past orders keep their own copy of the name and price. This cannot be undone.",
      confirmLabel: "Delete product",
      destructive: true,
    });
    if (!ok) return;

    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(slug)}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Could not delete the product.");
        return;
      }
      toast.success(`${name} deleted`);
      router.refresh();
    } catch {
      toast.error("Network error — the product was not deleted.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleDelete}
      className="text-xs uppercase tracking-[0.15em] text-ink-soft transition-colors hover:text-[#a4433f] disabled:opacity-50"
    >
      {busy ? "Deleting…" : "Delete"}
    </button>
  );
}
