"use client";

import { useActionState } from "react";
import { extractAction, type ExtractState } from "@/app/(app)/invoices/actions";
import { CreateInvoiceForm } from "./create-invoice-form";
import { Button } from "./ui/button";
import { Card, CardBody } from "./ui/card";
import { cn } from "@/lib/utils";
import type { Vendor } from "@/lib/types";

const initial: ExtractState = { status: "idle" };

export function UploadInvoice({
  vendors,
  compact = false,
}: {
  vendors: Vendor[];
  compact?: boolean;
}) {
  const [state, action, pending] = useActionState(extractAction, initial);

  if (state.status === "done" && state.draft) {
    return (
      <div className="space-y-5">
        {state.error ? (
          <p className="rounded-md border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
            {state.error}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            We read the invoice below. Check the fields against the document and
            fix anything that looks wrong, then save.
          </p>
        )}
        <CreateInvoiceForm
          defaults={state.draft.fields}
          file={{
            filePath: state.draft.filePath,
            fileType: state.draft.fileType,
          }}
          vendors={vendors}
          submitLabel="Save invoice"
        />
      </div>
    );
  }

  return (
    <Card>
      <CardBody>
        <form action={action} className="space-y-4">
          <label
            htmlFor="file"
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 text-center transition-colors hover:border-primary/40 hover:bg-muted/60",
              compact ? "p-6" : "p-10",
            )}
          >
            <span className="mb-1 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <svg
                viewBox="0 0 24 24"
                className="size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path
                  d="M12 16V4m0 0L8 8m4-4l4 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="font-medium">Choose an invoice photo or PDF</span>
            <span className="text-sm text-muted-foreground">
              On a phone you can take a photo directly. JPG, PNG, WEBP, or PDF
              (max 25 MB).
            </span>
            <input
              id="file"
              name="file"
              type="file"
              accept="image/*,application/pdf"
              capture="environment"
              required
              className="mt-3 block w-full max-w-xs text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-foreground hover:file:bg-primary-hover"
            />
          </label>

          {state.status === "error" && (
            <p className="text-sm text-danger" role="alert">
              {state.error}
            </p>
          )}

          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Reading invoice…" : "Upload & read"}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
