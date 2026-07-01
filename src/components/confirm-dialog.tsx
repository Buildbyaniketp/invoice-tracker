"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "./ui/button";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";

/**
 * Accessible confirmation modal whose confirm button submits a server action.
 * The overlay is rendered through a portal to <body> so it always centers on the
 * viewport — even when the trigger lives inside a transformed/positioned ancestor
 * (a CSS `transform` ancestor would otherwise become the containing block for
 * `position: fixed`).
 */
export function ConfirmDialog({
  trigger,
  triggerClassName,
  ariaLabel,
  title,
  description,
  confirmLabel = "Confirm",
  confirmVariant = "danger",
  action,
  hiddenFields = {},
}: {
  trigger: React.ReactNode;
  triggerClassName?: string;
  ariaLabel?: string;
  title: string;
  description: string;
  confirmLabel?: string;
  confirmVariant?: Variant;
  action: (formData: FormData) => void | Promise<void>;
  hiddenFields?: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);

  // Lock background scroll + close on Escape while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const overlay = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-foreground/40 backdrop-blur-sm"
        onClick={() => setOpen(false)}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-rise relative w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-lg"
      >
        <h2 className="font-display text-lg font-medium tracking-tight">
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
        <form action={action} className="mt-5 flex justify-end gap-2">
          {Object.entries(hiddenFields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" variant={confirmVariant}>
            {confirmLabel}
          </Button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={() => setOpen(true)}
        className={triggerClassName}
      >
        {trigger}
      </button>

      {open && createPortal(overlay, document.body)}
    </>
  );
}
