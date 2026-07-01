"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createVendorAction,
  type FormState,
} from "@/app/(app)/invoices/actions";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Field } from "./ui/label";

const initial: FormState = { error: null };

export function AddVendorForm() {
  const [state, action, pending] = useActionState(createVendorAction, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.saved) formRef.current?.reset();
  }, [state.saved]);

  return (
    <form
      ref={formRef}
      action={action}
      className="flex flex-wrap items-end gap-3"
    >
      <div className="w-full sm:w-64">
        <Field label="Vendor name" htmlFor="v_name">
          <Input id="v_name" name="name" required placeholder="e.g. Framesbazzar" />
        </Field>
      </div>
      <div className="w-full sm:w-56">
        <Field label="GSTIN (optional)" htmlFor="v_gstin">
          <Input id="v_gstin" name="gstin" />
        </Field>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add vendor"}
      </Button>
      {state.error && (
        <span className="text-sm text-danger" role="alert">
          {state.error}
        </span>
      )}
      {state.saved && !state.error && (
        <span className="text-sm text-success">Added ✓</span>
      )}
    </form>
  );
}
