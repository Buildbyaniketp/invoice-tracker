"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, assertManager } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { extractInvoice } from "@/lib/extraction";
import {
  INVOICE_BUCKET,
  ACCEPTED_MIME,
  MAX_UPLOAD_BYTES,
} from "@/lib/constants";
import type {
  ExtractedInvoice,
  InvoiceType,
  PaymentStatus,
} from "@/lib/types";

// --- form parsing helpers ------------------------------------------------
function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}
function num(fd: FormData, key: string): number | null {
  const v = str(fd, key);
  if (v === null) return null;
  const n = Number(v.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

type DB = Awaited<ReturnType<typeof createClient>>;

/** Upload an optional payment-receipt file from the form; returns its storage path. */
async function maybeUploadReceipt(
  supabase: DB,
  userId: string,
  fd: FormData,
): Promise<{ path: string | null; error?: string }> {
  const f = fd.get("receipt");
  if (!(f instanceof File) || f.size === 0) return { path: null };
  if (!ACCEPTED_MIME.includes(f.type as (typeof ACCEPTED_MIME)[number])) {
    return { path: null, error: "Receipt must be a JPG, PNG, WEBP, or PDF." };
  }
  if (f.size > MAX_UPLOAD_BYTES) {
    return { path: null, error: "Receipt file is too large (max 25 MB)." };
  }
  const ext = f.name.includes(".")
    ? f.name.split(".").pop()!.toLowerCase()
    : f.type === "application/pdf"
      ? "pdf"
      : "jpg";
  const path = `${userId}/receipt-${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await f.arrayBuffer());
  const { error } = await supabase.storage
    .from(INVOICE_BUCKET)
    .upload(path, buffer, { contentType: f.type, upsert: false });
  if (error) return { path: null, error: `Receipt upload failed: ${error.message}` };
  return { path };
}

// --- shared invoice payload from a form ----------------------------------
function invoiceDataFromForm(fd: FormData) {
  const invoiceType = str(fd, "invoice_type") as InvoiceType | null;
  return {
    vendor_name: str(fd, "vendor_name"),
    invoice_number: str(fd, "invoice_number"),
    invoice_date: str(fd, "invoice_date"),
    due_date: str(fd, "due_date"),
    invoice_type: invoiceType,
    gstin: str(fd, "gstin"),
    subtotal_amount: num(fd, "subtotal_amount"),
    tax_amount: num(fd, "tax_amount"),
    total_amount: num(fd, "total_amount"),
    currency: str(fd, "currency") ?? "INR",
    payment_method: str(fd, "payment_method"),
    notes: str(fd, "notes"),
  };
}

// =========================================================================
// Extraction (step 1 of upload): store file + read it with Claude
// =========================================================================
export interface ExtractDraft {
  filePath: string;
  fileType: "image" | "pdf";
  fields: ExtractedInvoice;
}
export interface ExtractState {
  status: "idle" | "done" | "error";
  error?: string;
  draft?: ExtractDraft;
}

export async function extractAction(
  _prev: ExtractState,
  formData: FormData,
): Promise<ExtractState> {
  const { userId } = await requireUser();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", error: "Choose an image or PDF to upload." };
  }
  if (!ACCEPTED_MIME.includes(file.type as (typeof ACCEPTED_MIME)[number])) {
    return {
      status: "error",
      error: "Unsupported file type. Upload a JPG, PNG, WEBP, or PDF.",
    };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { status: "error", error: "File is too large (max 25 MB)." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const fileType: "image" | "pdf" =
    file.type === "application/pdf" ? "pdf" : "image";
  const ext = file.name.includes(".")
    ? file.name.split(".").pop()!.toLowerCase()
    : fileType === "pdf"
      ? "pdf"
      : "jpg";
  const filePath = `${userId}/${crypto.randomUUID()}.${ext}`;

  const supabase = await createClient();
  const { error: uploadError } = await supabase.storage
    .from(INVOICE_BUCKET)
    .upload(filePath, buffer, { contentType: file.type, upsert: false });
  if (uploadError) {
    return { status: "error", error: `Upload failed: ${uploadError.message}` };
  }

  try {
    const fields = await extractInvoice(buffer.toString("base64"), file.type);
    return { status: "done", draft: { filePath, fileType, fields } };
  } catch (e) {
    // File is stored; let the user fill fields in manually on the review screen.
    return {
      status: "done",
      draft: {
        filePath,
        fileType,
        fields: emptyFields(),
      },
      error:
        e instanceof Error
          ? `Auto-read failed (${e.message}). Enter the details manually.`
          : "Auto-read failed. Enter the details manually.",
    };
  }
}

function emptyFields(): ExtractedInvoice {
  return {
    vendor_name: null,
    invoice_number: null,
    invoice_date: null,
    due_date: null,
    invoice_type: null,
    gstin: null,
    subtotal_amount: null,
    tax_amount: null,
    total_amount: null,
    currency: "INR",
    payment_method: null,
    notes: null,
  };
}

// =========================================================================
// Create (used by review-after-upload AND manual add)
// =========================================================================
export interface FormState {
  error: string | null;
  saved?: boolean;
}

export async function createInvoiceAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { userId } = await requireUser();
  const data = invoiceDataFromForm(formData);

  if (!data.vendor_name && !data.total_amount) {
    return { error: "Enter at least a vendor name or a total amount." };
  }

  const supabase = await createClient();

  const receipt = await maybeUploadReceipt(supabase, userId, formData);
  if (receipt.error) return { error: receipt.error };

  const { data: inserted, error } = await supabase
    .from("invoices")
    .insert({
      ...data,
      file_path: str(formData, "file_path"),
      file_type: str(formData, "file_type"),
      payment_receipt_path: receipt.path,
      payment_status: "Pending" as PaymentStatus,
      created_by: userId,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/invoices");
  redirect(`/invoices/${inserted.id}`);
}

// =========================================================================
// Update invoice data (staff + manager)
// =========================================================================
export async function updateInvoiceAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const id = str(formData, "id");
  if (!id) return { error: "Missing invoice id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("invoices")
    .update(invoiceDataFromForm(formData))
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/invoices");
  revalidatePath(`/invoices/${id}`);
  return { error: null, saved: true };
}

// =========================================================================
// Update payment (manager / supervisor only)
// =========================================================================
export async function updatePaymentAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  let userId: string;
  try {
    ({ userId } = await assertManager());
  } catch {
    return { error: "Only a supervisor can update payment details." };
  }

  const id = str(formData, "id");
  if (!id) return { error: "Missing invoice id." };

  const status = str(formData, "payment_status") as PaymentStatus | null;

  const supabase = await createClient();

  const receipt = await maybeUploadReceipt(supabase, userId, formData);
  if (receipt.error) return { error: receipt.error };

  const update: Record<string, unknown> = {
    payment_status: status ?? "Pending",
    amount_paid: num(formData, "amount_paid") ?? 0,
    paid_date: str(formData, "paid_date"),
    payment_method: str(formData, "payment_method"),
  };
  // Only overwrite the receipt when a new one was uploaded.
  if (receipt.path) update.payment_receipt_path = receipt.path;

  const { error } = await supabase.from("invoices").update(update).eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/invoices");
  revalidatePath(`/invoices/${id}`);
  return { error: null, saved: true };
}

// =========================================================================
// Delete (manager / supervisor only)
// =========================================================================
export async function deleteInvoiceAction(formData: FormData) {
  await assertManager();
  const id = String(formData.get("id") ?? "");
  const filePath = String(formData.get("file_path") ?? "");
  const receiptPath = String(formData.get("receipt_path") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("invoices").delete().eq("id", id);
  const toRemove = [filePath, receiptPath].filter(Boolean);
  if (toRemove.length) {
    await supabase.storage.from(INVOICE_BUCKET).remove(toRemove);
  }

  revalidatePath("/invoices");
  revalidatePath("/archive");
  redirect("/archive");
}

// =========================================================================
// Archive (soft delete) / Restore — manager only
// =========================================================================
export async function archiveInvoiceAction(formData: FormData) {
  await assertManager();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase
    .from("invoices")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id);

  revalidatePath("/invoices");
  revalidatePath("/archive");
  redirect("/invoices");
}

export async function restoreInvoiceAction(formData: FormData) {
  await assertManager();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("invoices").update({ archived_at: null }).eq("id", id);

  revalidatePath("/invoices");
  revalidatePath("/archive");
  redirect("/archive");
}

// =========================================================================
// Vendors — manager only (staff select from this list)
// =========================================================================
export async function createVendorAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await assertManager();
  } catch {
    return { error: "Only a supervisor can add vendors." };
  }

  const name = str(formData, "name");
  if (!name) return { error: "Enter a vendor name." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("vendors")
    .insert({ name, gstin: str(formData, "gstin") });

  if (error) {
    return {
      error: error.code === "23505" ? "That vendor already exists." : error.message,
    };
  }

  revalidatePath("/vendors");
  return { error: null, saved: true };
}

export async function deleteVendorAction(formData: FormData) {
  await assertManager();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("vendors").delete().eq("id", id);

  revalidatePath("/vendors");
  redirect("/vendors");
}
