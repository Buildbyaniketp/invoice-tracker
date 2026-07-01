"use client";

import { useActionState } from "react";
import {
  createInvoiceAction,
  type FormState,
} from "@/app/(app)/invoices/actions";
import { InvoiceFields, type InvoiceFieldDefaults } from "./invoice-fields";
import { Button } from "./ui/button";
import type { Vendor } from "@/lib/types";

const initial: FormState = { error: null };

export function CreateInvoiceForm({
  defaults,
  file,
  vendors,
  submitLabel = "Save invoice",
}: {
  defaults?: InvoiceFieldDefaults;
  file?: { filePath: string; fileType: string };
  vendors: Vendor[];
  submitLabel?: string;
}) {
  const [state, action, pending] = useActionState(createInvoiceAction, initial);

  return (
    <form action={action} className="space-y-6">
      <InvoiceFields defaults={defaults} vendors={vendors} />

      {file && (
        <>
          <input type="hidden" name="file_path" value={file.filePath} />
          <input type="hidden" name="file_type" value={file.fileType} />
        </>
      )}

      <div>
        <p className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Payment receipt (optional)
        </p>
        <input
          id="receipt"
          name="receipt"
          type="file"
          accept="image/*,application/pdf"
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted/70"
        />
        <p className="mt-1 text-xs text-muted-foreground/80">
          Screenshot/PDF of the payment, if you have it.
        </p>
      </div>

      {state.error && (
        <p className="text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
