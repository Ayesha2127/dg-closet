/**
 * Permission model — shared by client and server.
 * (Keep this file free of Node-only imports: it is used in the browser.)
 */

export const ALL_PERMISSIONS = [
  "orders.view",
  "orders.update",
  "payment.verify",
  "products.manage",
  "settings.view",
  "settings.manage",
  "team.manage",
  "audit.view",
] as const;

export type Permission = (typeof ALL_PERMISSIONS)[number];
export type Role = "owner" | "manager" | "developer" | "team";

export const ROLES: Role[] = ["owner", "manager", "developer", "team"];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: [...ALL_PERMISSIONS],
  // The manager runs the shop day-to-day — including the catalogue —
  // so products are part of the default set (owner can still revoke
  // individual permissions per user in Team & Access).
  manager: [
    "orders.view",
    "orders.update",
    "payment.verify",
    "products.manage",
  ],
  developer: [
    "orders.view",
    "orders.update",
    "payment.verify",
    "products.manage",
    "settings.view",
    "audit.view",
  ],
  team: ["orders.view"],
};

export type PublicAdminUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  permissions: Permission[];
  active: boolean;
  channels: { dashboard: boolean; email: boolean; push: boolean };
};

export function permissionsFor(role: Role): Permission[] {
  return [...ROLE_PERMISSIONS[role]];
}

export function hasPermission(
  user: Pick<PublicAdminUser, "active" | "permissions">,
  permission: Permission,
): boolean {
  return user.active && user.permissions.includes(permission);
}

export function isRole(value: string): value is Role {
  return (ROLES as string[]).includes(value);
}

export function isPermission(value: string): value is Permission {
  return (ALL_PERMISSIONS as readonly string[]).includes(value);
}
