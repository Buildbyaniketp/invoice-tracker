"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/app/login/actions";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/types";

const baseLinks = [
  { href: "/invoices", label: "Invoices" },
  { href: "/invoices/upload", label: "Upload" },
  { href: "/invoices/new", label: "Add" },
];

const managerLinks = [
  { href: "/vendors", label: "Vendors" },
  { href: "/reports", label: "Reports" },
  { href: "/archive", label: "Archive" },
];

export function NavBar({
  role,
  email,
}: {
  role: Role;
  email: string | null;
}) {
  const pathname = usePathname();
  const links =
    role === "manager" ? [...baseLinks, ...managerLinks] : baseLinks;

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-md print:hidden">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/invoices" className="group flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-primary ring-4 ring-primary/15 transition-transform group-hover:scale-110" />
          <span className="font-display text-lg font-medium tracking-tight">
            Chitrarupa
          </span>
          <span className="hidden text-sm text-muted-foreground sm:inline">
            Invoices
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          {links.map((l) => {
            const active =
              l.href === "/invoices"
                ? pathname === "/invoices"
                : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3 text-sm">
          <span className="hidden text-muted-foreground sm:inline">
            {email}
          </span>
          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs font-medium",
              role === "manager"
                ? "border-primary/25 bg-primary/10 text-primary"
                : "border-border bg-muted text-muted-foreground",
            )}
          >
            {role === "manager" ? "Supervisor" : "Staff"}
          </span>
          <form action={signOutAction}>
            <button
              type="submit"
              className="rounded-full px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
