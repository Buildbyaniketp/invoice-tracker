import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getInvoiceById, getSignedFileUrl } from "@/lib/invoices";
import { getVendors } from "@/lib/vendors";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { FileViewer } from "@/components/file-viewer";
import { PaymentPanel } from "@/components/payment-panel";
import { EditInvoiceForm } from "@/components/edit-invoice-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { archiveInvoiceAction } from "@/app/(app)/invoices/actions";
import { PAYMENT_STATUSES } from "@/lib/types";

const dangerBtn =
  "inline-flex h-10 items-center justify-center rounded-md bg-danger px-4 text-sm font-medium text-danger-foreground shadow-sm transition-colors hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ profile }, invoice] = await Promise.all([
    requireUser(),
    getInvoiceById(id),
  ]);
  if (!invoice) notFound();

  const isManager = profile.role === "manager";
  const [signedUrl, receiptUrl] = await Promise.all([
    getSignedFileUrl(invoice.file_path),
    getSignedFileUrl(invoice.payment_receipt_path),
  ]);
  const receiptIsPdf = (invoice.payment_receipt_path ?? "")
    .toLowerCase()
    .endsWith(".pdf");
  const vendors = await getVendors();
  const statusLabel =
    PAYMENT_STATUSES.find((s) => s.value === invoice.payment_status)?.label ??
    invoice.payment_status;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/invoices"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back to invoices
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-medium tracking-tight">
            {invoice.vendor_name ?? "Untitled invoice"}
          </h1>
          <StatusBadge status={invoice.payment_status} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground tnum">
          {invoice.invoice_number
            ? `Invoice #${invoice.invoice_number}`
            : "No invoice number"}{" "}
          · {formatCurrency(invoice.total_amount, invoice.currency)}
        </p>
      </div>

      {/* Document + payment side by side, so the supervisor can cross-check */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Original document</CardTitle>
          </CardHeader>
          <CardBody>
            <FileViewer url={signedUrl} fileType={invoice.file_type} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {isManager ? "Update payment" : "Payment"}
            </CardTitle>
          </CardHeader>
          <CardBody>
            {isManager ? (
              <PaymentPanel
                invoice={invoice}
                receiptUrl={receiptUrl}
                receiptIsPdf={receiptIsPdf}
              />
            ) : (
              <dl className="space-y-3 text-sm">
                <Row label="Status" value={statusLabel} />
                <Row
                  label="Amount paid"
                  value={formatCurrency(invoice.amount_paid, invoice.currency)}
                />
                <Row label="Paid date" value={formatDate(invoice.paid_date)} />
                <Row
                  label="Payment method"
                  value={invoice.payment_method ?? "—"}
                />
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Receipt</dt>
                  <dd className="font-medium">
                    {receiptUrl ? (
                      <a
                        href={receiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        View ↗
                      </a>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
                <p className="pt-2 text-xs text-muted-foreground">
                  Only a supervisor can change payment details.
                </p>
              </dl>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoice details</CardTitle>
        </CardHeader>
        <CardBody>
          <EditInvoiceForm invoice={invoice} vendors={vendors} />
        </CardBody>
      </Card>

      {isManager && (
        <Card className="border-danger/30">
          <CardHeader className="border-danger/30">
            <CardTitle className="text-danger">Danger zone</CardTitle>
          </CardHeader>
          <CardBody className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Move this invoice to the Archive. You can restore it later, or
              delete it permanently from there.
            </p>
            <ConfirmDialog
              ariaLabel="Delete invoice"
              trigger="Delete invoice"
              triggerClassName={dangerBtn}
              title="Delete this invoice?"
              description="It will be moved to the Archive, where you can restore it or delete it permanently."
              confirmLabel="Delete"
              action={archiveInvoiceAction}
              hiddenFields={{ id: invoice.id }}
            />
          </CardBody>
        </Card>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tnum">{value}</dd>
    </div>
  );
}
