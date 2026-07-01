import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getInvoices } from "@/lib/invoices";
import { formatCurrency } from "@/lib/utils";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { PrintButton } from "@/components/print-button";
import { PAYMENT_STATUSES, type Invoice, type PaymentStatus } from "@/lib/types";

export const metadata = { title: "Reports · Invoice Tracker" };

const paidOf = (i: Invoice) =>
  i.payment_status === "Paid"
    ? (i.total_amount ?? 0)
    : i.payment_status === "PartiallyPaid"
      ? (i.amount_paid ?? 0)
      : 0;

export default async function ReportsPage() {
  const { profile } = await requireUser();
  if (profile.role !== "manager") redirect("/invoices");

  const invoices = await getInvoices({}); // active only

  let invoiced = 0;
  let paid = 0;
  const statusAgg: Record<PaymentStatus, { count: number; amount: number }> = {
    Paid: { count: 0, amount: 0 },
    PartiallyPaid: { count: 0, amount: 0 },
    Pending: { count: 0, amount: 0 },
  };
  const vendorMap = new Map<
    string,
    { count: number; invoiced: number; paid: number }
  >();

  for (const i of invoices) {
    const t = i.total_amount ?? 0;
    const p = paidOf(i);
    invoiced += t;
    paid += p;
    statusAgg[i.payment_status].count += 1;
    statusAgg[i.payment_status].amount += t;
    const key = i.vendor_name?.trim() || "(no vendor)";
    const v = vendorMap.get(key) ?? { count: 0, invoiced: 0, paid: 0 };
    v.count += 1;
    v.invoiced += t;
    v.paid += p;
    vendorMap.set(key, v);
  }
  const outstanding = invoiced - paid;
  const vendors = [...vendorMap.entries()]
    .map(([name, v]) => ({ name, ...v, outstanding: v.invoiced - v.paid }))
    .sort((a, b) => b.invoiced - a.invoiced);
  const maxVendor = vendors[0]?.invoiced || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight">
            Reports
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Spend by vendor and payment status across {invoices.length} active
            invoice{invoices.length === 1 ? "" : "s"}.
          </p>
        </div>
        <PrintButton />
      </div>

      {/* Totals */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Total invoiced" value={formatCurrency(invoiced)} />
        <Stat label="Paid" value={formatCurrency(paid)} tone="success" />
        <Stat
          label="Outstanding"
          value={formatCurrency(outstanding)}
          tone="danger"
        />
      </div>

      {/* Status breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>By payment status</CardTitle>
        </CardHeader>
        <CardBody className="space-y-4">
          {PAYMENT_STATUSES.map((s) => {
            const agg = statusAgg[s.value];
            const pct = invoiced ? (agg.amount / invoiced) * 100 : 0;
            return (
              <div key={s.value}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium">
                    {s.label}{" "}
                    <span className="text-muted-foreground">({agg.count})</span>
                  </span>
                  <span className="tnum">{formatCurrency(agg.amount)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={
                      s.value === "Paid"
                        ? "h-full rounded-full bg-success"
                        : s.value === "PartiallyPaid"
                          ? "h-full rounded-full bg-warning"
                          : "h-full rounded-full bg-danger"
                    }
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardBody>
      </Card>

      {/* Vendor breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>By vendor</CardTitle>
        </CardHeader>
        {vendors.length === 0 ? (
          <CardBody className="text-sm text-muted-foreground">
            No invoices to report yet.
          </CardBody>
        ) : (
          <ul className="divide-y divide-border/60">
            {vendors.map((v) => {
              const paidPct = v.invoiced ? (v.paid / v.invoiced) * 100 : 0;
              const widthPct = (v.invoiced / maxVendor) * 100;
              return (
                <li key={v.name} className="px-5 py-3.5">
                  <div className="mb-1.5 flex items-center justify-between gap-4 text-sm">
                    <span className="truncate font-medium">
                      {v.name}{" "}
                      <span className="text-muted-foreground">({v.count})</span>
                    </span>
                    <span className="shrink-0 tnum">
                      {formatCurrency(v.invoiced)}
                    </span>
                  </div>
                  {/* outer width = share of largest vendor; inner = paid portion */}
                  <div
                    className="h-2.5 overflow-hidden rounded-full bg-danger/20"
                    style={{ width: `${Math.max(widthPct, 6)}%` }}
                  >
                    <div
                      className="h-full rounded-full bg-success"
                      style={{ width: `${paidPct}%` }}
                    />
                  </div>
                  <div className="mt-1 flex gap-4 text-xs text-muted-foreground tnum">
                    <span>Paid {formatCurrency(v.paid)}</span>
                    <span>Outstanding {formatCurrency(v.outstanding)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <p className="text-xs text-muted-foreground print:hidden">
        Tip: use “Download PDF”, then choose “Save as PDF” as the destination.
      </p>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "success" | "danger";
}) {
  return (
    <Card>
      <CardBody>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p
          className={
            "mt-1.5 font-display text-2xl font-medium tracking-tight tnum " +
            (tone === "success"
              ? "text-success"
              : tone === "danger"
                ? "text-danger"
                : "")
          }
        >
          {value}
        </p>
      </CardBody>
    </Card>
  );
}
