"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useDialogFocus } from "@/components/use-dialog-focus";

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button for destructive / hard-to-reverse actions. */
  destructive?: boolean;
};

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

/** await confirm({ title, message }) → true only when the user confirms. */
export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used within <ConfirmProvider>");
  return ctx;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }, []);

  // Escape always cancels; Enter must not confirm a destructive action.
  // Focus starts on Cancel for destructive dialogs and is restored to the
  // trigger when the dialog closes; Tab stays trapped inside the dialog.
  useDialogFocus(Boolean(options), {
    onClose: () => close(false),
    containerRef: dialogRef,
    initialFocus: () =>
      (options?.destructive ? cancelRef.current : confirmRef.current) ?? null,
  });

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/45 p-4"
          onClick={() => close(false)}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dg-confirm-title"
            aria-describedby="dg-confirm-message"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[1.25rem] border border-mauve/40 bg-ivory p-6 shadow-soft"
          >
            <h2
              id="dg-confirm-title"
              className="font-serif text-xl leading-snug text-ink"
            >
              {options.title}
            </h2>
            <p
              id="dg-confirm-message"
              className="mt-3 text-sm leading-relaxed text-ink-soft"
            >
              {options.message}
            </p>

            <div className="mt-6 flex gap-3">
              <button
                ref={confirmRef}
                type="button"
                onClick={() => close(true)}
                className={
                  options.destructive
                    ? "flex-1 rounded-full border border-[#a4433f] bg-[#a4433f] px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-[#8d3734]"
                    : "btn-primary flex-1"
                }
              >
                {options.confirmLabel ?? "Confirm"}
              </button>
              <button
                ref={cancelRef}
                type="button"
                onClick={() => close(false)}
                className="btn-outline flex-1"
              >
                {options.cancelLabel ?? "Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
