"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ALL_PERMISSIONS,
  ROLES,
  ROLE_PERMISSIONS,
  type Permission,
  type Role,
} from "@/lib/permissions";
import PasswordInput from "@/components/admin/PasswordInput";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";

type Session = {
  id: string;
  userAgent: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  revokedAt: string | null;
};

type TeamUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  permissions: Permission[];
  active: boolean;
  channels: { dashboard: boolean; email: boolean; push: boolean };
  createdAt: string;
  sessions: Session[];
};

export default function TeamManager({
  users,
  currentUserId,
  keyActive,
  keyRotatedAt,
}: {
  users: TeamUser[];
  currentUserId: string;
  keyActive: boolean;
  keyRotatedAt: string | null;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<Role>("team");
  const [newPerms, setNewPerms] = useState<Permission[]>(ROLE_PERMISSIONS.team);
  const [confirmKey, setConfirmKey] = useState("");

  const [rotateKey, setRotateKey] = useState("");
  const [showKeyPanel, setShowKeyPanel] = useState(false);

  const call = async (
    url: string,
    method: string,
    body?: Record<string, unknown>,
    successMessage?: string,
  ): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Action failed.");
        return false;
      }
      router.refresh();
      if (successMessage) toast.success(successMessage);
      return true;
    } catch {
      setError("Network error — please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const togglePerm = (perm: Permission, list: Permission[], set: (v: Permission[]) => void) =>
    set(list.includes(perm) ? list.filter((p) => p !== perm) : [...list, perm]);

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await call(
      "/api/admin/team",
      "POST",
      {
        name: newName,
        email: newEmail,
        role: newRole,
        permissions: newPerms,
        confirmKey,
      },
      "Team member added — they can now activate their own device",
    );
    if (ok) {
      setNewName("");
      setNewEmail("");
      setConfirmKey("");
    }
  };

  return (
    <div className="space-y-8">
      {error && (
        <p aria-live="assertive" className="rounded-sm border border-[#a4433f]/30 bg-[#a4433f]/5 p-3 text-sm text-[#a4433f]">
          {error}
        </p>
      )}

      <section className="rounded-sm border border-ink/10 bg-white p-5 sm:p-6">
        <h2 className="font-serif text-2xl text-ink">Add a team member</h2>
        <p className="mt-1.5 text-sm text-ink-soft">
          New members activate their own device with the shared key using the
          email you add here. Re-authorisation with the key is required.
        </p>

        <form onSubmit={addUser} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="tm-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">Name</label>
            <input id="tm-name" className="input-field" value={newName} onChange={(e) => setNewName(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="tm-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">Email</label>
            <input id="tm-email" type="email" className="input-field" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="tm-role" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">Role</label>
            <select
              id="tm-role"
              className="input-field"
              value={newRole}
              onChange={(e) => {
                const role = e.target.value as Role;
                setNewRole(role);
                setNewPerms(ROLE_PERMISSIONS[role]);
              }}
            >
              {ROLES.map((r) => (
                <option key={r} value={r} className="capitalize">{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tm-confirm" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Confirm access key <span className="text-mauve-deep">*</span>
            </label>
            <PasswordInput
              id="tm-confirm"
              value={confirmKey}
              onChange={setConfirmKey}
              required
            />
          </div>

          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Permissions
            </legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {ALL_PERMISSIONS.map((perm) => (
                <label key={perm} className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#8b5f77]"
                    checked={newPerms.includes(perm)}
                    onChange={() => togglePerm(perm, newPerms, setNewPerms)}
                  />
                  {perm}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="sm:col-span-2">
            <button type="submit" disabled={busy} className="btn-primary disabled:opacity-50">
              {busy ? "Adding…" : "Add member"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-sm border border-ink/10 bg-white p-5 sm:p-6">
        <h2 className="font-serif text-2xl text-ink">Authorised users</h2>
        <ul className="mt-5 divide-y divide-ink/10">
          {users.map((u) => (
            <UserRow
              key={u.id}
              user={u}
              isSelf={u.id === currentUserId}
              busy={busy}
              call={call}
            />
          ))}
        </ul>
      </section>

      <section className="rounded-sm border border-chocolate/30 bg-ivory-deep/60 p-5 sm:p-6">
        <h2 className="font-serif text-2xl text-ink">Shared activation key</h2>
        <p className="mt-1.5 text-sm text-ink-soft">
          Status:{" "}
          <strong className={keyActive ? "text-mauve-deep" : "text-[#a4433f]"}>
            {keyActive ? "active" : "disabled"}
          </strong>
          {keyRotatedAt && (
            <span className="text-taupe"> · last changed {new Date(keyRotatedAt).toLocaleString("en-GB")}</span>
          )}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-taupe">
          Rotating the key does not sign out existing devices — revoke sessions
          individually if needed. New devices must use the new key.
        </p>

        {!showKeyPanel ? (
          <button
            type="button"
            onClick={() => setShowKeyPanel(true)}
            className="btn-outline mt-4"
          >
            Rotate or disable key
          </button>
        ) : (
          <div className="mt-4 space-y-3 border-t border-ink/10 pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="rot-new" className="mb-1.5 block text-xs text-taupe">New key (min 8 chars)</label>
                <input id="rot-new" className="input-field font-mono" value={rotateKey} onChange={(e) => setRotateKey(e.target.value)} />
              </div>
              <div>
                <label htmlFor="rot-confirm" className="mb-1.5 block text-xs text-taupe">Confirm current key</label>
                <PasswordInput
                  id="rot-confirm"
                  value={confirmKey}
                  onChange={setConfirmKey}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await confirm({
                    title: "Rotate the activation key?",
                    message:
                      "Existing devices stay signed in, but any new device must use the new key. Make sure you have saved the new key before leaving this page.",
                    confirmLabel: "Rotate key",
                  });
                  if (!ok) return;
                  const saved = await call(
                    "/api/admin/activation-key",
                    "POST",
                    { mode: "rotate", newKey: rotateKey, confirmKey },
                    "Activation key rotated",
                  );
                  if (saved) { setRotateKey(""); setShowKeyPanel(false); }
                }}
                className="btn-primary disabled:opacity-50"
              >
                Rotate key
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await confirm({
                    title: "Disable activation entirely?",
                    message:
                      "No new device will be able to activate until you re-enable it. Devices already signed in keep their access.",
                    confirmLabel: "Disable activation",
                    destructive: true,
                  });
                  if (!ok) return;
                  const saved = await call(
                    "/api/admin/activation-key",
                    "POST",
                    { mode: "disable", confirmKey },
                    "Activation disabled",
                  );
                  if (saved) setShowKeyPanel(false);
                }}
                className="btn-outline disabled:opacity-50"
              >
                Disable activation
              </button>
              <button type="button" onClick={() => setShowKeyPanel(false)} className="link-underline text-ink">
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function UserRow({
  user,
  isSelf,
  busy,
  call,
}: {
  user: TeamUser;
  isSelf: boolean;
  busy: boolean;
  call: (
    url: string,
    method: string,
    body?: Record<string, unknown>,
    successMessage?: string,
  ) => Promise<boolean>;
}) {
  const confirm = useConfirm();
  const [editing, setEditing] = useState(false);
  const [role, setRole] = useState<Role>(user.role);
  const [perms, setPerms] = useState<Permission[]>(user.permissions);
  const [channels, setChannels] = useState(user.channels);
  const [rowKey, setRowKey] = useState("");

  const activeSessions = user.sessions.filter((s) => !s.revokedAt);

  return (
    <li className="py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium text-ink">
            {user.name} {isSelf && <span className="text-xs text-mauve-deep">(you)</span>}
          </p>
          <p className="text-sm text-ink-soft">{user.email}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.15em] text-taupe">
            {user.role} · {user.permissions.length} permissions ·{" "}
            <span className={user.active ? "text-mauve-deep" : "text-[#a4433f]"}>
              {user.active ? "active" : "revoked"}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="text-xs uppercase tracking-[0.15em] text-ink-soft hover:text-ink"
          >
            {editing ? "Close" : "Edit"}
          </button>
          {!isSelf && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await confirm({
                    title: user.active
                      ? `Deactivate ${user.name}?`
                      : `Reactivate ${user.name}?`,
                    message: user.active
                      ? "Their sessions are revoked immediately and they can no longer sign in until you reactivate them."
                      : "They will be able to sign in again with the shared activation key.",
                    confirmLabel: user.active ? "Deactivate" : "Reactivate",
                    destructive: user.active,
                  });
                  if (!ok) return;
                  await call(
                    `/api/admin/team/${user.id}`,
                    "PATCH",
                    { active: !user.active, confirmKey: rowKey },
                    user.active
                      ? `${user.name} deactivated`
                      : `${user.name} reactivated`,
                  );
                }}
                className="text-xs uppercase tracking-[0.15em] text-ink-soft hover:text-[#a4433f]"
              >
                {user.active ? "Deactivate" : "Reactivate"}
              </button>
          )}
        </div>
      </div>

      {editing && (
        <div className="mt-4 rounded-sm border border-ink/10 bg-ivory-deep/50 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-taupe" htmlFor={`role-${user.id}`}>Role</label>
              <select
                id={`role-${user.id}`}
                className="input-field"
                value={role}
                onChange={(e) => {
                  const r = e.target.value as Role;
                  setRole(r);
                  setPerms(ROLE_PERMISSIONS[r]);
                }}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-taupe" htmlFor={`ck-${user.id}`}>Confirm access key *</label>
              <PasswordInput
                id={`ck-${user.id}`}
                value={rowKey}
                onChange={setRowKey}
                placeholder="Enter the shared access key"
              />
            </div>
          </div>

          <fieldset className="mt-4">
            <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-ink">Permissions</legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {ALL_PERMISSIONS.map((perm) => (
                <label key={perm} className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#8b5f77]"
                    checked={perms.includes(perm)}
                    onChange={() =>
                      setPerms(
                        perms.includes(perm)
                          ? perms.filter((p) => p !== perm)
                          : [...perms, perm],
                      )
                    }
                  />
                  {perm}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-4">
            <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-ink">Notification channels</legend>
            <div className="flex flex-wrap gap-4">
              {(["dashboard", "email", "push"] as const).map((ch) => (
                <label key={ch} className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#8b5f77]"
                    checked={channels[ch]}
                    onChange={() => setChannels({ ...channels, [ch]: !channels[ch] })}
                  />
                  {ch}
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              const ok = await confirm({
                title: "Save access changes?",
                message: `Role, permissions and notification settings for ${user.name} will be updated immediately.`,
                confirmLabel: "Save changes",
              });
              if (!ok) return;
              await call(
                `/api/admin/team/${user.id}`,
                "PATCH",
                { role, permissions: perms, channels, confirmKey: rowKey },
                "Access changes saved",
              ).then((saved) => {
                if (saved) {
                  setEditing(false);
                  setRowKey("");
                }
              });
            }}
            className="btn-primary mt-4 disabled:opacity-50"
          >
            Save changes
          </button>
        </div>
      )}

      <div className="mt-3 space-y-2">
        {activeSessions.length === 0 && (
          <p className="text-xs text-taupe">No active devices.</p>
        )}
        {activeSessions.map((s) => (
          <div
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-ink/10 bg-white px-3 py-2 text-xs"
          >
            <span className="truncate text-ink-soft">
              {s.userAgent.slice(0, 70) || "unknown device"} · last seen{" "}
              {new Date(s.lastSeenAt).toLocaleString("en-GB")}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const ok = await confirm({
                  title: "Revoke this device?",
                  message:
                    "That device is signed out immediately and will need the shared activation key again.",
                  confirmLabel: "Revoke device",
                  destructive: true,
                });
                if (!ok) return;
                await call(
                  `/api/admin/sessions/${s.id}`,
                  "DELETE",
                  undefined,
                  "Device revoked",
                );
              }}
              className="uppercase tracking-[0.15em] text-[#a4433f] hover:underline"
            >
              Revoke device
            </button>
          </div>
        ))}
      </div>
    </li>
  );
}
