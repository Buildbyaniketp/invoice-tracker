import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getInvoices } from "@/lib/invoices";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  restoreInvoiceAction,
  deleteInvoiceAction,
} from "@/app/(app)/invoices/actions";

export const metadata = { title: "Archive · Invoice Tracker" };

export default async function ArchivePage() {
  const { profile } = await requireUser();
  if (profile.role !== "manager") redirect("/invoices");

  const invoices = await getInvoices({ archived: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium tracking-tight">
          Archive
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Deleted invoices live here. Restore them, or remove them permanently.
        </p>
      </div>

      {invoices.length === 0 ? (
        <Card>
          <CardBody className="py-16 text-center text-sm text-muted-foreground">
            The archive is empty.
          </CardBody>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border/60">
            {invoices.map((inv) => (
              <li
                key={inv.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/invoices/${inv.id}`}
                      className="font-medium tracking-tight hover:text-primary"
                    >
                      {inv.vendor_name ?? "—"}
                    </Link>
                    <StatusBadge status={inv.payment_status} />
                  </div>
                  <p className="text-sm text-muted-foreground tnum">
                    {inv.invoice_number ?? "No number"} ·{" "}
                    {formatCurrency(inv.total_amount, inv.currency)} ·{" "}
                    {formatDate(inv.invoice_date)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <form action={restoreInvoiceAction}>
                    <input type="hidden" name="id" value={inv.id} />
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center rounded-md border border-border bg-card px-3 text-sm font-medium shadow-xs transition-colors hover:bg-muted"
                    >
                      Restore
                    </button>
                  </form>

                  <ConfirmDialog
                    ariaLabel="Delete permanently"
                    trigger="Delete permanently"
                    triggerClassName="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-danger transition-colors hover:bg-danger/10"
                    title="Permanently delete?"
                    description="This removes the invoice and its uploaded files for good. This cannot be undone."
                    confirmLabel="Delete forever"
                    action={deleteInvoiceAction}
                    hiddenFields={{
                      id: inv.id,
                      file_path: inv.file_path ?? "",
                      receipt_path: inv.payment_receipt_path ?? "",
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
