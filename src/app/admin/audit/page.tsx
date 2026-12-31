import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/server/admin";
import { listAudit } from "@/lib/server/audit";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const auth = await getSessionUser();
  if (!auth) redirect("/admin");
  if (!hasPermission(auth.user, "audit.view")) redirect("/admin");

  const entries = await listAudit(300);

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Traceability</p>
        <h1 className="mt-3 font-serif text-3xl text-ink sm:text-4xl">Audit log</h1>
        <p className="mt-3 max-w-2xl text-sm text-ink-soft">
          Important actions — activations, payment decisions, order changes,
          team and key management — newest first.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-sm border border-dashed border-mauve/60 bg-rose/40 px-6 py-12 text-center">
          <p className="font-serif text-xl text-ink">No entries yet</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-sm border border-ink/10 bg-white">
          <ul className="divide-y divide-ink/10">
            {entries.map((e) => (
              <li key={e.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-ink">{e.action}</p>
                  <p className="text-xs text-taupe">
                    {e.actorEmail ?? "system"}
                    {e.target ? ` → ${e.target}` : ""}
                    {Object.keys(e.meta).length > 0
                      ? ` · ${JSON.stringify(e.meta)}`
                      : ""}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-taupe">
                  {new Date(e.at).toLocaleString("en-GB")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
