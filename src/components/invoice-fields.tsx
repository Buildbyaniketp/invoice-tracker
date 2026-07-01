import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PaymentMethodSelect } from "@/components/ui/payment-method-select";
import { VendorSelect } from "@/components/ui/vendor-select";
import { INVOICE_TYPES, type Vendor } from "@/lib/types";

export interface InvoiceFieldDefaults {
  vendor_name?: string | null;
  invoice_number?: string | null;
  invoice_date?: string | null;
  due_date?: string | null;
  invoice_type?: string | null;
  gstin?: string | null;
  subtotal_amount?: number | null;
  tax_amount?: number | null;
  total_amount?: number | null;
  currency?: string | null;
  payment_method?: string | null;
  notes?: string | null;
}

const val = (v: string | number | null | undefined) =>
  v === null || v === undefined ? "" : String(v);

/** The editable invoice-data inputs, shared across create / edit / review. */
export function InvoiceFields({
  defaults = {},
  vendors,
}: {
  defaults?: InvoiceFieldDefaults;
  vendors: Vendor[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field
          label="Vendor"
          htmlFor="vendor_name"
          hint={
            vendors.length === 0
              ? "No vendors yet — a supervisor needs to add vendors first."
              : undefined
          }
        >
          <VendorSelect
            id="vendor_name"
            defaultValue={defaults.vendor_name}
            vendors={vendors}
          />
        </Field>
      </div>

      <Field label="Invoice number" htmlFor="invoice_number">
        <Input
          id="invoice_number"
          name="invoice_number"
          defaultValue={val(defaults.invoice_number)}
        />
      </Field>

      <Field label="Invoice type" htmlFor="invoice_type">
        <Select
          id="invoice_type"
          name="invoice_type"
          defaultValue={val(defaults.invoice_type)}
        >
          <option value="">—</option>
          {INVOICE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Invoice date" htmlFor="invoice_date">
        <Input
          id="invoice_date"
          name="invoice_date"
          type="date"
          defaultValue={val(defaults.invoice_date)}
        />
      </Field>

      <Field label="Due date" htmlFor="due_date">
        <Input
          id="due_date"
          name="due_date"
          type="date"
          defaultValue={val(defaults.due_date)}
        />
      </Field>

      <Field label="GSTIN" htmlFor="gstin">
        <Input id="gstin" name="gstin" defaultValue={val(defaults.gstin)} />
      </Field>

      <Field label="Currency" htmlFor="currency">
        <Input
          id="currency"
          name="currency"
          defaultValue={val(defaults.currency) || "INR"}
        />
      </Field>

      <Field label="Subtotal" htmlFor="subtotal_amount">
        <Input
          id="subtotal_amount"
          name="subtotal_amount"
          type="number"
          step="0.01"
          defaultValue={val(defaults.subtotal_amount)}
        />
      </Field>

      <Field label="Tax" htmlFor="tax_amount">
        <Input
          id="tax_amount"
          name="tax_amount"
          type="number"
          step="0.01"
          defaultValue={val(defaults.tax_amount)}
        />
      </Field>

      <Field label="Total" htmlFor="total_amount">
        <Input
          id="total_amount"
          name="total_amount"
          type="number"
          step="0.01"
          defaultValue={val(defaults.total_amount)}
        />
      </Field>

      <Field label="Payment method" htmlFor="payment_method">
        <PaymentMethodSelect
          id="payment_method"
          defaultValue={defaults.payment_method}
        />
      </Field>

      <div className="sm:col-span-2">
        <Field label="Notes" htmlFor="notes">
          <Textarea id="notes" name="notes" defaultValue={val(defaults.notes)} />
        </Field>
      </div>
    </div>
  );
}
