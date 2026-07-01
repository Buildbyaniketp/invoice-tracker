/** Shared domain types, mirroring the Supabase schema (supabase/schema.sql). */

export type Role = "staff" | "manager";

export type PaymentStatus = "Paid" | "PartiallyPaid" | "Pending";

export type InvoiceType = "GST" | "NonGST";

export const PAYMENT_STATUSES: { value: PaymentStatus; label: string }[] = [
  { value: "Pending", label: "Unpaid" },
  { value: "PartiallyPaid", label: "Partially Paid" },
  { value: "Paid", label: "Paid" },
];

export const INVOICE_TYPES: { value: InvoiceType; label: string }[] = [
  { value: "GST", label: "GST" },
  { value: "NonGST", label: "Non-GST" },
];

/** Standard payment methods (dropdown options). */
export const PAYMENT_METHODS = [
  "UPI",
  "Bank transfer",
  "NEFT",
  "Cash",
  "Cheque",
] as const;

export interface Profile {
  id: string;
  full_name: string | null;
  role: Role;
}

export interface Vendor {
  id: string;
  name: string;
  gstin: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  vendor_name: string | null;
  invoice_number: string | null;
  invoice_date: string | null; // yyyy-mm-dd
  due_date: string | null;
  invoice_type: InvoiceType | null;
  gstin: string | null;
  subtotal_amount: number | null;
  tax_amount: number | null;
  total_amount: number | null;
  currency: string;
  payment_status: PaymentStatus;
  payment_method: string | null;
  amount_paid: number;
  paid_date: string | null;
  notes: string | null;
  file_path: string | null;
  file_type: "image" | "pdf" | null;
  payment_receipt_path: string | null;
  archived_at: string | null;
  raw_extraction: Record<string, unknown> | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/** The fields Claude extracts from an invoice document. */
export interface ExtractedInvoice {
  vendor_name: string | null;
  invoice_number: string | null;
  invoice_date: string | null;
  due_date: string | null;
  invoice_type: InvoiceType | null;
  gstin: string | null;
  subtotal_amount: number | null;
  tax_amount: number | null;
  total_amount: number | null;
  currency: string | null;
  payment_method: string | null;
  notes: string | null;
}
