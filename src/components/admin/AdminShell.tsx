"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { PublicAdminUser } from "@/lib/permissions";
import { useDialogFocus } from "@/components/use-dialog-focus";

type Notice = {
  id: string;
  title: string;
  body: string;
  orderNumber: string | null;
  createdAt: string;
  read: boolean;
};

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

type PushState = "unsupported" | "off" | "on" | "busy" | "error";

function PushEnable() {
  const [state, setState] = useState<PushState>("off");

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setState("unsupported");
      return;
    }
    navigator.serviceWorker
      .getRegistration()
      .then(async (reg) => {
        const sub = await reg?.pushManager.getSubscription();
        setState(sub ? "on" : "off");
      })
      .catch(() => setState("off"));
  }, []);

  const toggle = async () => {
    if (state === "on") {
      setState("busy");
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        if (sub) {
          await fetch("/api/admin/push", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          });
          await sub.unsubscribe();
        }
        setState("off");
      } catch {
        setState("error");
      }
      return;
    }

    setState("busy");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("off");
        return;
      }
      const reg =
        (await navigator.serviceWorker.getRegistration()) ??
        (await navigator.serviceWorker.register("/sw.js"));
      const res = await fetch("/api/admin/push");
      const data = await res.json();
      if (!res.ok || !data.publicKey) throw new Error("no key");
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(data.publicKey),
      });
      const save = await fetch("/api/admin/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!save.ok) throw new Error("save failed");
      setState("on");
    } catch {
      setState("error");
    }
  };

  if (state === "unsupported") return null;

  const label =
    state === "on"
      ? "Push on"
      : state === "busy"
        ? "…"
        : state === "error"
          ? "Retry push"
          : "Enable push";

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={state === "busy"}
      title={
        state === "on"
          ? "Order alerts are on for this device — tap to turn off"
          : "Get a browser alert when a new order arrives"
      }
      className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors sm:inline-flex ${
        state === "on"
          ? "border-mauve-deep bg-rose text-mauve-deep"
          : "border-ink/20 text-ink-soft hover:border-ink/50"
      }`}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill={state === "on" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5 1.5 5h-15S6 13 6 9Z" strokeLinejoin="round" />
        <path d="M10 19a2 2 0 0 0 4 0" strokeLinecap="round" />
      </svg>
      {label}
    </button>
  );
}

function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<Notice[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const load = async () => {
    try {
      const res = await fetch("/api/admin/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setUnread(data.unread);
      setItems(data.notifications);
    } catch {
      // polling failure is non-fatal
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 30_000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const markAll = async () => {
    await fetch("/api/admin/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: "all" }),
    });
    load();
  };

  const openNotice = async (n: Notice) => {
    if (!n.read) {
      await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [n.id] }),
      });
    }
    setOpen(false);
    if (n.orderNumber) router.push(`/admin/orders/${n.orderNumber}`);
    else load();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Notifications (${unread} unread)`}
        aria-expanded={open}
        aria-controls="admin-notifications"
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-full p-2 text-ink transition-colors hover:bg-ink/5"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5 1.5 5h-15S6 13 6 9Z" strokeLinejoin="round" />
          <path d="M10 19a2 2 0 0 0 4 0" strokeLinecap="round" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-mauve-deep px-1 text-[10px] font-medium text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          id="admin-notifications"
          className="absolute right-0 top-12 z-50 w-[min(20rem,calc(100vw-2rem))] rounded-sm border border-ink/10 bg-white shadow-soft"
        >
          <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
              Notifications
            </p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="text-xs text-mauve-deep hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-taupe">
                No notifications yet.
              </li>
            )}
            {items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => openNotice(n)}
                  className={`block w-full border-b border-ink/5 px-4 py-3 text-left transition-colors hover:bg-rose/40 ${
                    n.read ? "opacity-60" : ""
                  }`}
                >
                  <span className="block text-sm font-medium text-ink">{n.title}</span>
                  <span className="mt-0.5 block text-xs text-ink-soft">{n.body}</span>
                  <span className="mt-1 block text-[11px] text-taupe">
                    {new Date(n.createdAt).toLocaleString("en-GB")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const navItems = [
  { href: "/admin", label: "Overview", permission: null },
  { href: "/admin/orders", label: "Orders", permission: "orders.view" },
  { href: "/admin/products", label: "Products", permission: "products.manage" },
  { href: "/admin/collections", label: "Collections", permission: "products.manage" },
  { href: "/admin/team", label: "Team & Access", permission: "team.manage" },
  { href: "/admin/audit", label: "Audit log", permission: "audit.view" },
  { href: "/admin/settings", label: "Settings", permission: "settings.view" },
] as const;

export default function AdminShell({
  user,
  children,
}: {
  user: PublicAdminUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  useDialogFocus(menuOpen, {
    onClose: () => setMenuOpen(false),
    containerRef: drawerRef,
  });

  useEffect(() => setMenuOpen(false), [pathname]);

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin");
    router.refresh();
  };

  const can = (permission: string | null) =>
    permission === null || user.permissions.includes(permission as never);

  const links = navItems.filter((item) => can(item.permission));

  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className="border-b border-white/10 px-6 py-5">
        <p className="font-serif text-xl tracking-widest text-ivory">DG CLOSET</p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.3em] text-mauve">
          Admin dashboard
        </p>
      </div>
      <ul className="flex-1 px-3 py-4">
        {links.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`mb-1 block rounded-sm px-4 py-2.5 text-sm transition-colors ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-ivory/70 hover:bg-white/5 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-white/10 px-6 py-4">
        <p className="truncate text-sm text-ivory">{user.name}</p>
        <p className="truncate text-xs capitalize text-mauve">{user.role}</p>
        <button
          type="button"
          onClick={logout}
          className="mt-3 text-xs uppercase tracking-[0.2em] text-ivory/60 transition-colors hover:text-white"
        >
          Sign out
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-dvh bg-ivory-deep">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 bg-ink lg:block">
        {sidebar}
      </aside>

      {menuOpen && (
        <div ref={drawerRef} id="admin-mobile-menu" className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-ink/50"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-64 bg-ink">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 border-b border-ink/10 bg-ivory/90 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open menu"
                aria-expanded={menuOpen}
                aria-controls="admin-mobile-menu"
                onClick={() => setMenuOpen(true)}
                className="rounded-full p-2 text-ink hover:bg-ink/5 lg:hidden"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
                </svg>
              </button>
              <p className="truncate text-xs font-semibold uppercase tracking-[0.25em] text-ink">
                Dashboard
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-4">
              <PushEnable />
              <NotificationBell />
              <span className="hidden text-sm text-ink-soft sm:inline">
                {user.email}
              </span>
              <span className="hidden rounded-full bg-mauve-deep px-3 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-white sm:inline">
                {user.role}
              </span>
              <button
                type="button"
                onClick={logout}
                className="whitespace-nowrap text-[11px] uppercase tracking-[0.12em] text-ink-soft transition-colors hover:text-ink sm:text-xs sm:tracking-[0.15em]"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

        {/* Root layout already renders the page <main> — this is content only. */}
        <div className="mx-auto max-w-[1400px] px-4 py-7 sm:px-6">{children}</div>
      </div>
    </div>
  );
}
