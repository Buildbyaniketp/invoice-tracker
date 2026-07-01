"use client";

import { useActionState } from "react";
import {
  updateInvoiceAction,
  type FormState,
} from "@/app/(app)/invoices/actions";
import { InvoiceFields } from "./invoice-fields";
import { Button } from "./ui/button";
import type { Invoice, Vendor } from "@/lib/types";

const initial: FormState = { error: null };

export function EditInvoiceForm({
  invoice,
  vendors,
}: {
  invoice: Invoice;
  vendors: Vendor[];
}) {
  const [state, action, pending] = useActionState(updateInvoiceAction, initial);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="id" value={invoice.id} />
      <InvoiceFields defaults={invoice} vendors={vendors} />

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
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
