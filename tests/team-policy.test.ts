import { describe, expect, it } from "vitest";
import { ALL_PERMISSIONS, ROLE_PERMISSIONS, type Permission, type Role } from "@/lib/permissions";
import type { AdminUser } from "@/lib/server/admin";
import {
  validateNewTeamMember,
  validateOwnerSecurityAction,
  validateSessionRevocation,
  validateTeamUserDeletion,
  validateTeamUserPatch,
} from "@/lib/server/team-policy";

function user(
  id: string,
  role: Role,
  permissions: Permission[],
  active = true,
): AdminUser {
  return {
    id,
    name: id,
    email: `${id}@example.com`,
    role,
    permissions,
    active,
    channels: { dashboard: true, email: true, push: false },
    createdAt: new Date().toISOString(),
    createdBy: null,
  };
}

const owner = user("owner", "owner", [...ALL_PERMISSIONS]);
const manager = user("manager", "manager", [...ROLE_PERMISSIONS.manager]);
const delegated = user("delegated", "manager", [
  ...ROLE_PERMISSIONS.manager,
  "team.manage",
]);
const developer = user("developer", "developer", [...ROLE_PERMISSIONS.developer]);

describe("team access policy", () => {
  it("preserves the current owner, manager and developer role definitions", () => {
    expect(owner.permissions).toEqual([...ALL_PERMISSIONS]);
    expect(manager.permissions).toEqual(ROLE_PERMISSIONS.manager);
    expect(developer.permissions).toEqual(ROLE_PERMISSIONS.developer);
  });

  it("prevents delegated team managers from creating owners or granting higher access", () => {
    expect(validateNewTeamMember(delegated, "owner", [...ALL_PERMISSIONS])).toMatchObject({
      ok: false,
      status: 403,
    });
    expect(
      validateNewTeamMember(delegated, "team", ["orders.view", "team.manage"]),
    ).toMatchObject({ ok: false, status: 403 });
    expect(
      validateNewTeamMember(delegated, "team", ["orders.view", "settings.manage"]),
    ).toMatchObject({ ok: false, status: 403 });
    expect(
      validateNewTeamMember(delegated, "team", ["orders.view", "audit.view"]),
    ).toMatchObject({ ok: false, status: 403 });
  });

  it("prevents delegated self-escalation and owner-account changes", () => {
    expect(
      validateTeamUserPatch(delegated, delegated, { role: "owner" }, [owner, delegated]),
    ).toMatchObject({ ok: false, status: 403 });
    expect(
      validateTeamUserPatch(
        delegated,
        delegated,
        { permissions: [...ALL_PERMISSIONS] },
        [owner, delegated],
      ),
    ).toMatchObject({ ok: false, status: 403 });
    expect(
      validateTeamUserPatch(delegated, owner, { active: false }, [owner, delegated]),
    ).toMatchObject({ ok: false, status: 403 });
    expect(
      validateTeamUserPatch(delegated, owner, { role: "manager" }, [owner, delegated]),
    ).toMatchObject({ ok: false, status: 403 });
  });

  it("protects the last active owner from demotion, lockout and deletion", () => {
    const secondOwner = user("owner-2", "owner", [...ALL_PERMISSIONS], false);
    expect(
      validateTeamUserPatch(owner, owner, { role: "manager" }, [owner, secondOwner]),
    ).toMatchObject({ ok: false, status: 409 });
    expect(
      validateTeamUserPatch(owner, owner, { active: false }, [owner, secondOwner]),
    ).toMatchObject({ ok: false, status: 409 });
    expect(
      validateTeamUserPatch(
        owner,
        owner,
        { permissions: ["orders.view", "team.manage"] },
        [owner, secondOwner],
      ),
    ).toMatchObject({ ok: false, status: 409 });
    expect(validateTeamUserDeletion(owner, owner, [owner, secondOwner])).toMatchObject({
      ok: false,
      status: 409,
    });
  });

  it("allows the owner to manage legitimate non-owner access", () => {
    expect(validateNewTeamMember(owner, "owner", [...ALL_PERMISSIONS])).toEqual({ ok: true });
    expect(
      validateTeamUserPatch(owner, manager, { permissions: [...ROLE_PERMISSIONS.developer] }, [
        owner,
        manager,
      ]),
    ).toEqual({ ok: true });
    expect(validateTeamUserDeletion(owner, manager, [owner, manager])).toEqual({ ok: true });
  });

  it("protects owner sessions while preserving own-session access", () => {
    expect(
      validateSessionRevocation(delegated, "delegated-session", { id: "owner-session", userId: owner.id }, owner),
    ).toMatchObject({ ok: false, status: 403 });
    expect(
      validateSessionRevocation(owner, "owner-session", { id: "manager-session", userId: manager.id }, manager),
    ).toEqual({ ok: true });
    expect(
      validateSessionRevocation(delegated, "delegated-session", { id: "delegated-session", userId: delegated.id }, delegated),
    ).toEqual({ ok: true });
  });

  it("restricts activation-key security actions to the owner", () => {
    expect(validateOwnerSecurityAction(owner)).toEqual({ ok: true });
    expect(validateOwnerSecurityAction(delegated)).toMatchObject({ ok: false, status: 403 });
    expect(validateOwnerSecurityAction(manager)).toMatchObject({ ok: false, status: 403 });
  });
});
