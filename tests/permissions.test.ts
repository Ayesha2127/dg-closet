import { describe, expect, it } from "vitest";
import {
  ALL_PERMISSIONS,
  ROLE_PERMISSIONS,
  ROLES,
  hasPermission,
  isPermission,
  isRole,
  permissionsFor,
} from "@/lib/permissions";

describe("roles and permissions", () => {
  it("defines the four roles used by the dashboard", () => {
    expect(ROLES).toEqual(["owner", "manager", "developer", "team"]);
  });

  it("gives the owner every permission", () => {
    expect(ROLE_PERMISSIONS.owner).toEqual([...ALL_PERMISSIONS]);
  });

  it("lets the manager run orders AND the catalogue, but never the team", () => {
    expect(ROLE_PERMISSIONS.manager).toEqual([
      "orders.view",
      "orders.update",
      "payment.verify",
      "products.manage",
    ]);
    expect(ROLE_PERMISSIONS.manager).not.toContain("team.manage");
    expect(ROLE_PERMISSIONS.manager).not.toContain("settings.manage");
  });

  it("gives the developer catalogue access but never team management", () => {
    expect(ROLE_PERMISSIONS.developer).toContain("products.manage");
    expect(ROLE_PERMISSIONS.developer).toContain("audit.view");
    expect(ROLE_PERMISSIONS.developer).not.toContain("team.manage");
    expect(ROLE_PERMISSIONS.developer).not.toContain("settings.manage");
  });

  it("grants access only to active users holding the permission", () => {
    const manager = { active: true, permissions: ROLE_PERMISSIONS.manager };
    expect(hasPermission(manager, "orders.view")).toBe(true);
    expect(hasPermission(manager, "payment.verify")).toBe(true);
    expect(hasPermission(manager, "team.manage")).toBe(false);

    const deactivated = { active: false, permissions: [...ALL_PERMISSIONS] };
    expect(hasPermission(deactivated, "orders.view")).toBe(false);
  });

  it("returns a copy from permissionsFor so callers cannot mutate the defaults", () => {
    const list = permissionsFor("manager");
    list.push("team.manage");
    expect(ROLE_PERMISSIONS.manager).not.toContain("team.manage");
  });

  it("guards unknown roles and permission strings", () => {
    expect(isRole("owner")).toBe(true);
    expect(isRole("root")).toBe(false);
    expect(isPermission("orders.view")).toBe(true);
    expect(isPermission("orders.delete")).toBe(false);
  });
});
