"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const addMonths = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth() + n, 1);

function label(from: string | null, to: string | null) {
  const fmt = (s: string) =>
    parse(s).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  const fmtY = (s: string) =>
    parse(s).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  if (from && to) return `${fmt(from)} – ${fmtY(to)}`;
  if (from) return `From ${fmtY(from)}`;
  if (to) return `Until ${fmtY(to)}`;
  return "Any date";
}

/** Calendar range picker. Renders hidden `from`/`to` inputs for the parent GET form. */
export function DateRangeFilter({
  initialFrom,
  initialTo,
}: {
  initialFrom?: string;
  initialTo?: string;
}) {
  const [from, setFrom] = useState<string | null>(initialFrom ?? null);
  const [to, setTo] = useState<string | null>(initialTo ?? null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<Date>(
    parse(initialFrom ?? initialTo ?? iso(new Date())),
  );

  const ref = useRef<HTMLDivElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function pick(day: string) {
    if (!from || (from && to)) {
      setFrom(day);
      setTo(null);
    } else if (day < from) {
      setFrom(day);
    } else {
      setTo(day);
    }
  }

  function clear() {
    setFrom(null);
    setTo(null);
  }

  function apply() {
    setOpen(false);
    hiddenRef.current?.form?.requestSubmit();
  }

  // build the 6-week grid for the viewed month
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });

  return (
    <div className="relative" ref={ref}>
      <input ref={hiddenRef} type="hidden" name="from" value={from ?? ""} />
      <input type="hidden" name="to" value={to ?? ""} />

      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Invoice date
      </label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 text-left text-sm shadow-xs transition-colors hover:border-input/80 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 sm:w-60",
          !from && !to && "text-muted-foreground",
        )}
      >
        <span className="truncate">{label(from, to)}</span>
        <svg
          viewBox="0 0 24 24"
          className="size-4 shrink-0 text-muted-foreground"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <rect x="3" y="4.5" width="18" height="16" rx="2" />
          <path d="M3 9h18M8 2.5v4M16 2.5v4" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-2 w-72 rounded-xl border border-border bg-card p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setView((v) => addMonths(v, -1))}
              className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
              aria-label="Previous month"
            >
              ‹
            </button>
            <span className="font-display text-sm font-medium">
              {MONTHS[view.getMonth()]} {view.getFullYear()}
            </span>
            <button
              type="button"
              onClick={() => setView((v) => addMonths(v, 1))}
              className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
              aria-label="Next month"
            >
              ›
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted-foreground">
            {WEEKDAYS.map((w, i) => (
              <span key={i} className="py-1">
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-0.5 text-center text-sm">
            {cells.map((d) => {
              const ds = iso(d);
              const inMonth = d.getMonth() === view.getMonth();
              const isStart = ds === from;
              const isEnd = ds === to;
              const inRange = from && to && ds > from && ds < to;
              return (
                <button
                  key={ds}
                  type="button"
                  onClick={() => pick(ds)}
                  className={cn(
                    "mx-auto flex size-9 items-center justify-center rounded-md transition-colors",
                    !inMonth && "text-muted-foreground/40",
                    inRange && "bg-primary/10 text-primary",
                    (isStart || isEnd) &&
                      "bg-primary text-primary-foreground hover:bg-primary",
                    !isStart && !isEnd && "hover:bg-muted",
                  )}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5">
            <button
              type="button"
              onClick={clear}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={apply}
              className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
