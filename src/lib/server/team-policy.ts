import type { Permission, PublicAdminUser, Role } from "../permissions";
import type { AdminUser } from "./admin";

type Actor = PublicAdminUser;
type Target = AdminUser;
type PolicyResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

type AccessPatch = {
  role?: Role;
  permissions?: Permission[];
  active?: boolean;
};

const OWNER_ONLY_PERMISSIONS: Permission[] = ["team.manage", "settings.manage"];

function ok(): PolicyResult {
  return { ok: true };
}

function fail(status: number, error: string): PolicyResult {
  return { ok: false, status, error };
}

export function validateNewTeamMember(
  actor: Actor,
  role: Role,
  permissions: Permission[],
): PolicyResult {
  if (!actor.active || !actor.permissions.includes("team.manage")) {
    return fail(403, "You do not have permission to manage team members.");
  }
  if (role === "owner" && actor.role !== "owner") {
    return fail(403, "Only the Owner can create Owner accounts.");
  }
  if (actor.role !== "owner") {
    if (permissions.some((p) => OWNER_ONLY_PERMISSIONS.includes(p))) {
      return fail(403, "Only the Owner can grant team or settings management permissions.");
    }
    if (permissions.some((p) => !actor.permissions.includes(p))) {
      return fail(403, "You cannot grant permissions you do not have.");
    }
  }
  return ok();
}

export function validateTeamUserPatch(
  actor: Actor,
  target: Target,
  patch: AccessPatch,
  users: Target[],
): PolicyResult {
  if (!actor.active || !actor.permissions.includes("team.manage")) {
    return fail(403, "You do not have permission to manage team members.");
  }

  const nextRole = patch.role ?? target.role;
  if (actor.role !== "owner" && (target.role === "owner" || nextRole === "owner")) {
    return fail(403, "Only the Owner can modify Owner accounts or assign the Owner role.");
  }

  const activeOwners = users.filter((u) => u.role === "owner" && u.active);
  const isLastActiveOwner =
    target.role === "owner" && target.active && activeOwners.length <= 1;
  if (
    isLastActiveOwner &&
    (patch.active === false ||
      (patch.role !== undefined && patch.role !== "owner") ||
      (patch.permissions !== undefined &&
        (!patch.permissions.includes("team.manage") ||
          !patch.permissions.includes("settings.manage"))))
  ) {
    return fail(409, "The last active Owner must retain active Owner access.");
  }

  if (target.id === actor.id) {
    if (patch.role !== undefined) {
      return fail(403, "You cannot change your own role.");
    }
    if (patch.permissions !== undefined) {
      return fail(403, "You cannot change your own permissions.");
    }
    if (patch.active === false) {
      return fail(403, "You cannot deactivate your own account.");
    }
  }

  if (patch.permissions !== undefined && actor.role !== "owner") {
    if (patch.permissions.some((p) => OWNER_ONLY_PERMISSIONS.includes(p))) {
      return fail(403, "Only the Owner can grant team or settings management permissions.");
    }
    if (patch.permissions.some((p) => !actor.permissions.includes(p))) {
      return fail(403, "You cannot grant permissions you do not have.");
    }
  }

  if (nextRole === "owner" && patch.permissions !== undefined) {
    if (
      !patch.permissions.includes("team.manage") ||
      !patch.permissions.includes("settings.manage")
    ) {
      return fail(400, "Owner accounts must retain team and settings management permissions.");
    }
  }

  return ok();
}

export function validateTeamUserDeletion(
  actor: Actor,
  target: Target,
  users: Target[],
): PolicyResult {
  if (!actor.active || !actor.permissions.includes("team.manage")) {
    return fail(403, "You do not have permission to manage team members.");
  }
  if (target.id === actor.id) {
    return fail(409, "You cannot deactivate your own account.");
  }
  if (target.role === "owner" && actor.role !== "owner") {
    return fail(403, "Only the Owner can deactivate an Owner account.");
  }
  const activeOwners = users.filter((u) => u.role === "owner" && u.active);
  if (target.role === "owner" && target.active && activeOwners.length <= 1) {
    return fail(409, "The last active Owner cannot be removed.");
  }
  return ok();
}

export function validateSessionRevocation(
  actor: Actor,
  actorSessionId: string,
  session: { id: string; userId: string },
  targetUser: Pick<AdminUser, "id" | "role"> | undefined,
): PolicyResult {
  if (session.id === actorSessionId) return ok();
  if (!actor.active || !actor.permissions.includes("team.manage")) {
    return fail(403, "You do not have permission to revoke other devices.");
  }
  if (!targetUser) {
    return fail(404, "Session user not found.");
  }
  if (targetUser.role === "owner" && actor.role !== "owner") {
    return fail(403, "Only the Owner can revoke Owner sessions.");
  }
  return ok();
}

export function validateOwnerSecurityAction(actor: Actor): PolicyResult {
  if (!actor.active || actor.role !== "owner" || !actor.permissions.includes("team.manage")) {
    return fail(403, "Only the Owner can perform this security action.");
  }
  return ok();
}
