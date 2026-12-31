import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission, readAdmin } from "@/lib/server/admin";
import { readStoreConfig } from "@/lib/server/store-config";
import { toPublicConfig } from "@/config/store";
import { emailMode, listEmailLogs } from "@/lib/server/email";
import StoreSettingsForm from "@/components/admin/StoreSettingsForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const auth = await getSessionUser();
  if (!auth) redirect("/admin");
  if (!hasPermission(auth.user, "settings.view")) redirect("/admin");

  const [store, cfg] = await Promise.all([readAdmin(), readStoreConfig()]);
  const pub = toPublicConfig(cfg);
  const logs = await listEmailLogs(8);
  const canEdit = hasPermission(auth.user, "settings.manage");

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Configuration</p>
        <h1 className="mt-3 font-serif text-3xl text-ink sm:text-4xl">Settings</h1>
      </div>

      <section className="rounded-sm border border-ink/10 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-ink">Store configuration</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Currency: <strong className="text-ink">{pub.currency}</strong>
              {pub.isPlaceholder && (
                <span className="ml-2 rounded-full bg-rose px-2.5 py-0.5 text-[11px] uppercase tracking-[0.12em] text-mauve-deep">
                  placeholder
                </span>
              )}
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-3 text-sm">
          <li className="flex justify-between gap-4 border-b border-ink/5 pb-3">
            <span className="text-ink-soft">Delivery charge · Karachi</span>
            <span className="text-ink">PKR {pub.deliveryCharges.karachi}</span>
          </li>
          <li className="flex justify-between gap-4 border-b border-ink/5 pb-3">
            <span className="text-ink-soft">Delivery charge · outside Karachi</span>
            <span className="text-ink">PKR {pub.deliveryCharges.outsideKarachi}</span>
          </li>
          <li className="flex justify-between gap-4 border-b border-ink/5 pb-3">
            <span className="text-ink-soft">Contact email</span>
            <span className={pub.contactEmail ? "text-ink" : "text-taupe"}>
              {pub.contactEmail ?? "Not configured"}
            </span>
          </li>
          <li className="flex justify-between gap-4">
            <span className="text-ink-soft">Payment method</span>
            <span className="text-right text-ink">
              Bank transfer
              <span
                className={`block text-xs ${pub.isPlaceholder ? "text-mauve-deep" : "text-taupe"}`}
              >
                {pub.isPlaceholder
                  ? "details pending configuration"
                  : "configured"}
              </span>
            </span>
          </li>
        </ul>

        {canEdit ? (
          <div className="mt-6 border-t border-ink/10 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
              Edit details
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-taupe">
              Saved values are shown to customers at checkout. Re-enter the
              activation key with every change — it is never displayed.
            </p>
            <StoreSettingsForm config={cfg} />
          </div>
        ) : (
          <p className="mt-5 rounded-sm border border-dashed border-chocolate/40 bg-ivory-deep/60 p-4 text-xs text-ink-soft">
            You need the settings.manage permission to edit these values.
          </p>
        )}
      </section>

      <section className="rounded-sm border border-ink/10 bg-white p-5">
        <h2 className="font-serif text-xl text-ink">Email</h2>
        <p className="mt-2 text-sm text-ink-soft">
          Mode:{" "}
          <strong className={emailMode() === "live" ? "text-mauve-deep" : "text-ink"}>
            {emailMode() === "live" ? "Live (Resend)" : "Development — logged, not sent"}
          </strong>
        </p>
        <p className="mt-1 text-xs text-taupe">
          Live sending activates automatically when RESEND_API_KEY and
          EMAIL_ENABLED=true are configured with a verified domain.
        </p>
        <ul className="mt-4 divide-y divide-ink/10 border-t border-ink/10">
          {logs.length === 0 && (
            <li className="py-4 text-sm text-taupe">No email activity yet.</li>
          )}
          {logs.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span className="text-ink">{l.subject}</span>
              <span className="text-xs text-taupe">
                {l.recipient} · {l.status} ·{" "}
                {new Date(l.at).toLocaleString("en-GB")}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-sm border border-ink/10 bg-white p-5">
        <h2 className="font-serif text-xl text-ink">Access</h2>
        <ul className="mt-3 space-y-2 text-sm text-ink-soft">
          <li>
            Users: <strong className="text-ink">{store.users.length}</strong> ·
            active sessions:{" "}
            <strong className="text-ink">
              {store.sessions.filter((s) => !s.revokedAt).length}
            </strong>
          </li>
          <li>
            Activation key:{" "}
            <strong className={store.activationKey.hash ? "text-mauve-deep" : "text-[#a4433f]"}>
              {store.activationKey.hash ? "active" : "disabled"}
            </strong>
            {store.activationKey.rotatedAt &&
              ` · changed ${new Date(store.activationKey.rotatedAt).toLocaleString("en-GB")}`}
          </li>
        </ul>
      </section>
    </div>
  );
}
