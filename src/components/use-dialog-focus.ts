"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Accessible behaviour for custom dialogs:
 *  - moves focus into the dialog on open (explicit target or first control)
 *  - traps Tab / Shift+Tab inside the dialog
 *  - closes on Escape
 *  - restores focus to the triggering element on close
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type Options = {
  onClose: () => void;
  containerRef: RefObject<HTMLElement | null>;
  /** Focused on open instead of the first focusable element. */
  initialFocus?: () => HTMLElement | null;
};

export function useDialogFocus(
  open: boolean,
  { onClose, containerRef, initialFocus }: Options,
): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const initialFocusRef = useRef(initialFocus);
  initialFocusRef.current = initialFocus;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const container = containerRef.current;
    const target =
      initialFocusRef.current?.() ??
      container?.querySelector<HTMLElement>(FOCUSABLE) ??
      container;
    target?.focus();
    return () => {
      opener?.focus?.();
    };
  }, [open, containerRef]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const container = containerRef.current;
      if (!container) return;
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE),
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !container.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !container.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, containerRef]);
}
