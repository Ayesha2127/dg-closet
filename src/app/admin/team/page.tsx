import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/session";
import { activationIsActive, hasPermission, readAdmin } from "@/lib/server/admin";
import TeamManager from "@/components/admin/TeamManager";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const auth = await getSessionUser();
  if (!auth) redirect("/admin");
  if (!hasPermission(auth.user, "team.manage")) redirect("/admin");

  const store = await readAdmin();

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Settings</p>
        <h1 className="mt-3 font-serif text-3xl text-ink sm:text-4xl">Team &amp; Access</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
          Authorise team members, assign roles and permissions, manage their
          devices, and rotate the shared activation key. Every change requires
          re-entering the access key and is written to the audit log.
        </p>
      </div>

      <TeamManager
        users={store.users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          permissions: u.permissions,
          active: u.active,
          channels: u.channels,
          createdAt: u.createdAt,
          sessions: store.sessions
            .filter((s) => s.userId === u.id)
            .map((s) => ({
              id: s.id,
              userAgent: s.userAgent,
              createdAt: s.createdAt,
              lastSeenAt: s.lastSeenAt,
              expiresAt: s.expiresAt,
              revokedAt: s.revokedAt,
            })),
        }))}
        currentUserId={auth.user.id}
        keyActive={activationIsActive(store)}
        keyRotatedAt={store.activationKey.rotatedAt}
      />
    </div>
  );
}
