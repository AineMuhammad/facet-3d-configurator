"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";
import { CloseIcon } from "./icons";

/** Native <dialog>: focus trapping, Esc to close and inert background come for free. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto w-[calc(100%-2rem)] rounded-[1.25rem] border border-border bg-surface p-0 text-foreground shadow-pop backdrop:bg-[#0d0d12]/40 backdrop:backdrop-blur-sm ${size === "lg" ? "max-w-2xl" : "max-w-md"}`}
    >
      <div className="flex items-center justify-between px-5 pb-1 pt-4">
        <h2 id={titleId} className="text-base font-semibold tracking-tight">
          {title}
        </h2>
        <button type="button" className="btn btn-ghost btn-icon -mr-2 size-9 text-muted" onClick={onClose} aria-label="Close dialog">
          <CloseIcon />
        </button>
      </div>
      {open && (
        <>
          <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-border bg-surface-muted/50 px-5 py-3">{footer}</div>}
        </>
      )}
    </dialog>
  );
}
