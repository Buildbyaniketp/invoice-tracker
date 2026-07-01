import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getInvoices } from "@/lib/invoices";
import { PAYMENT_STATUSES, type PaymentStatus } from "@/lib/types";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { DateRangeFilter } from "@/components/date-range-filter";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { UploadInvoice } from "@/components/upload-invoice";
import { getVendors } from "@/lib/vendors";
import { archiveInvoiceAction } from "@/app/(app)/invoices/actions";

const iconBtn =
  "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted";

export const metadata = { title: "Invoices · Invoice Tracker" };

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    q?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const sp = await searchParams;
  const status = (sp.status as PaymentStatus | "all") || "all";
  const search = sp.q ?? "";
  const from = sp.from || undefined;
  const to = sp.to || undefined;

  const [{ profile }, invoices, vendors] = await Promise.all([
    requireUser(),
    getInvoices({ status, search, from, to }),
    getVendors(),
  ]);
  const isManager = profile.role === "manager";

  const totalValue = invoices.reduce((s, i) => s + (i.total_amount ?? 0), 0);
  const outstanding = invoices.reduce(
    (s, i) =>
      i.payment_status === "Paid"
        ? s
        : s + ((i.total_amount ?? 0) - (i.amount_paid ?? 0)),
    0,
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight">
            Invoices
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track vendor bills and their payment status.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/invoices/upload">
            <Button>Upload invoice</Button>
          </Link>
          <Link href="/invoices/new">
            <Button variant="outline">Add manually</Button>
          </Link>
        </div>
      </div>

      {/* Quick upload widget */}
      <UploadInvoice vendors={vendors} compact />

      {/* Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard label="Invoices" value={String(invoices.length)} />
        <SummaryCard label="Total value" value={formatCurrency(totalValue)} />
        <SummaryCard
          label="Outstanding"
          value={formatCurrency(outstanding)}
          accent
        />
      </div>

      {/* Filters */}
      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-border/70 bg-card/60 p-3 shadow-xs"
      >
        <div className="w-full sm:w-56">
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Search
          </label>
          <Input
            name="q"
            defaultValue={search}
            placeholder="Vendor or invoice #"
          />
        </div>
        <div className="w-full sm:w-44">
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Status
          </label>
          <Select name="status" defaultValue={status}>
            <option value="all">All</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>
        <DateRangeFilter initialFrom={from} initialTo={to} />
        <Button type="submit" variant="secondary">
          Apply
        </Button>
        {(search || status !== "all" || from || to) && (
          <Link
            href="/invoices"
            className="self-center text-sm text-muted-foreground hover:text-foreground"
          >
            Clear
          </Link>
        )}
      </form>

      {/* List */}
      {invoices.length === 0 ? (
        <Card>
          <CardBody className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <svg
                viewBox="0 0 24 24"
                className="size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path
                  d="M7 3h7l5 5v13a0 0 0 0 1 0 0H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"
                  strokeLinejoin="round"
                />
                <path d="M13 3v6h6" strokeLinejoin="round" />
              </svg>
            </span>
            <p className="text-sm text-muted-foreground">
              No invoices yet.
            </p>
            <Link href="/invoices/upload">
              <Button size="sm">Upload your first invoice</Button>
            </Link>
          </CardBody>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {/* header row (desktop) */}
          <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 border-b border-border/70 bg-muted/40 px-5 py-2.5 text-xs font-medium uppercase tracking-wide text-muted-foreground sm:grid">
            <span>Vendor</span>
            <span>Invoice #</span>
            <span>Date</span>
            <span className="text-right">Total</span>
            <span className="w-28 text-right">Status</span>
          </div>
          <ul className="divide-y divide-border/60">
            {invoices.map((inv) => (
              <li key={inv.id} className="relative">
                <Link
                  href={`/invoices/${inv.id}`}
                  className={cn(
                    "group grid grid-cols-1 gap-1 px-5 py-3.5 transition-colors hover:bg-muted/40 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-center sm:gap-4",
                    isManager && "pr-20",
                  )}
                >
                  <span className="font-medium tracking-tight group-hover:text-primary">
                    {inv.vendor_name ?? "—"}
                  </span>
                  <span className="text-sm text-muted-foreground tnum">
                    {inv.invoice_number ?? "—"}
                  </span>
                  <span className="text-sm text-muted-foreground tnum">
                    {formatDate(inv.invoice_date)}
                  </span>
                  <span className="text-sm font-medium tnum sm:text-right">
                    {formatCurrency(inv.total_amount, inv.currency)}
                  </span>
                  <span className="w-28 sm:text-right">
                    <StatusBadge status={inv.payment_status} />
                  </span>
                </Link>

                {isManager && (
                  <div className="absolute right-4 top-3 flex items-center gap-1 sm:top-1/2 sm:-translate-y-1/2">
                    <Link
                      href={`/invoices/${inv.id}`}
                      aria-label="Edit invoice"
                      title="Edit / update status"
                      className={cn(iconBtn, "hover:text-primary")}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="size-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      >
                        <path
                          d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </Link>
                    <ConfirmDialog
                      ariaLabel="Delete invoice"
                      triggerClassName={cn(iconBtn, "hover:text-danger")}
                      trigger={
                        <svg
                          viewBox="0 0 24 24"
                          className="size-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        >
                          <path
                            d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      }
                      title="Delete this invoice?"
                      description="It will be moved to the Archive, where you can restore it or delete it permanently."
                      confirmLabel="Delete"
                      action={archiveInvoiceAction}
                      hiddenFields={{ id: inv.id }}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Card className={cn(accent && "border-primary/30 bg-primary/[0.04]")}>
      <CardBody className="p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p
          className={cn(
            "mt-1.5 font-display text-2xl font-medium tracking-tight tnum",
            accent && "text-primary",
          )}
        >
          {value}
        </p>
      </CardBody>
    </Card>
  );
}
