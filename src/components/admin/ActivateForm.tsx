"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PasswordInput from "@/components/admin/PasswordInput";

export default function ActivateForm() {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, name, email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Activation failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-ivory px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="font-serif text-4xl tracking-[0.15em] text-ink">DG CLOSET</p>
          <p className="mt-2 text-xs uppercase tracking-[0.35em] text-mauve-deep">
            Device activation
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-sm border-2 border-mauve-deep bg-white p-7 shadow-soft"
        >
          <h1 className="font-serif text-2xl text-ink">Authorise this device</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Enter the shared admin access key once. This device will stay
            signed in until you sign out or access is revoked.
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="act-key" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Admin access key <span className="text-mauve-deep">*</span>
              </label>
              <PasswordInput
                id="act-key"
                value={key}
                onChange={setKey}
                required
              />
            </div>
            <div>
              <label htmlFor="act-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Your name <span className="text-mauve-deep">*</span>
              </label>
              <input
                id="act-name"
                className="input-field"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="act-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Your email <span className="text-mauve-deep">*</span>
              </label>
              <input
                id="act-email"
                type="email"
                className="input-field"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <p className="mt-1.5 text-xs text-taupe">
                Must match an authorised admin email. The first activation
                creates the Owner account.
              </p>
            </div>
          </div>

          {error && (
            <p aria-live="assertive" className="mt-4 rounded-sm border border-[#a4433f]/30 bg-[#a4433f]/5 p-3 text-sm text-[#a4433f]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-primary mt-6 w-full disabled:opacity-50"
          >
            {busy ? "Activating…" : "Activate device"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-taupe">
          Sessions are stored server-side in HTTP-only cookies. The access key
          is never sent to the browser after activation.
        </p>
      </div>
    </div>
  );
}
