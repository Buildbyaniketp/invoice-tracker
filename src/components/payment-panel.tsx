"use client";

import { useActionState } from "react";
import {
  updatePaymentAction,
  type FormState,
} from "@/app/(app)/invoices/actions";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Select } from "./ui/select";
import { Field } from "./ui/label";
import { PaymentMethodSelect } from "./ui/payment-method-select";
import { PAYMENT_STATUSES, type Invoice } from "@/lib/types";

const initial: FormState = { error: null };

export function PaymentPanel({
  invoice,
  receiptUrl,
  receiptIsPdf,
}: {
  invoice: Invoice;
  receiptUrl: string | null;
  receiptIsPdf: boolean;
}) {
  const [state, action, pending] = useActionState(updatePaymentAction, initial);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={invoice.id} />

      <Field label="Status" htmlFor="payment_status">
        <Select
          id="payment_status"
          name="payment_status"
          defaultValue={invoice.payment_status}
        >
          {PAYMENT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Amount paid" htmlFor="amount_paid">
          <Input
            id="amount_paid"
            name="amount_paid"
            type="number"
            step="0.01"
            defaultValue={invoice.amount_paid ?? 0}
          />
        </Field>
        <Field label="Paid date" htmlFor="paid_date">
          <Input
            id="paid_date"
            name="paid_date"
            type="date"
            defaultValue={invoice.paid_date ?? ""}
          />
        </Field>
      </div>

      <Field label="Payment method" htmlFor="pp_payment_method">
        <PaymentMethodSelect
          id="pp_payment_method"
          defaultValue={invoice.payment_method}
        />
      </Field>

      {/* Payment receipt: view current + upload/replace */}
      <div>
        <p className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Payment receipt
        </p>
        {receiptUrl ? (
          <div className="mb-2 space-y-2 rounded-lg border border-border/70 bg-muted/30 p-2">
            {receiptIsPdf ? (
              <div className="px-1 py-2 text-sm text-muted-foreground">
                PDF receipt attached.
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={receiptUrl}
                alt="Payment receipt"
                className="max-h-56 w-full rounded-md border border-border object-contain"
              />
            )}
            <a
              href={receiptUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center text-sm font-medium text-primary hover:underline"
            >
              Open receipt ↗
            </a>
          </div>
        ) : (
          <p className="mb-2 text-sm text-muted-foreground">
            No receipt attached yet.
          </p>
        )}
        <input
          id="receipt"
          name="receipt"
          type="file"
          accept="image/*,application/pdf"
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted/70"
        />
        <p className="mt-1 text-xs text-muted-foreground/80">
          Upload a screenshot/PDF of the payment as reference (optional).
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Update payment"}
        </Button>
        {state.error && (
          <span className="text-sm text-danger" role="alert">
            {state.error}
          </span>
        )}
        {state.saved && !state.error && (
          <span className="text-sm text-success">Saved ✓</span>
        )}
      </div>
    </form>
  );
}
