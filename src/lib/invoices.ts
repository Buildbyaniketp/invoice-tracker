import "server-only";
import { createClient } from "@/lib/supabase/server";
import { INVOICE_BUCKET, SIGNED_URL_TTL } from "@/lib/constants";
import type { Invoice, PaymentStatus } from "@/lib/types";

export interface InvoiceFilters {
  status?: PaymentStatus | "all";
  search?: string;
  /** Inclusive invoice-date range, yyyy-mm-dd. */
  from?: string;
  to?: string;
  /** false (default) = active only; true = archived only. */
  archived?: boolean;
}

/** List invoices, newest first, with optional status / text / date-range filters. */
export async function getInvoices(filters: InvoiceFilters = {}): Promise<
  Invoice[]
> {
  const supabase = await createClient();
  let query = supabase
    .from("invoices")
    .select("*")
    .order("created_at", { ascending: false });

  // Active vs archived (soft-deleted) invoices.
  query = filters.archived
    ? query.not("archived_at", "is", null)
    : query.is("archived_at", null);

  if (filters.status && filters.status !== "all") {
    query = query.eq("payment_status", filters.status);
  }

  if (filters.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    query = query.or(`vendor_name.ilike.${term},invoice_number.ilike.${term}`);
  }

  if (filters.from) query = query.gte("invoice_date", filters.from);
  if (filters.to) query = query.lte("invoice_date", filters.to);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Invoice[];
}

/** Fetch a single invoice by id, or null if not found. */
export async function getInvoiceById(id: string): Promise<Invoice | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Invoice) ?? null;
}

/** Generate a short-lived signed URL for a stored file, or null. */
export async function getSignedFileUrl(
  filePath: string | null,
): Promise<string | null> {
  if (!filePath) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(INVOICE_BUCKET)
    .createSignedUrl(filePath, SIGNED_URL_TTL);
  if (error) return null;
  return data?.signedUrl ?? null;
}
