import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { EXTRACTION_MODEL } from "@/lib/constants";
import type { ExtractedInvoice } from "@/lib/types";

let _client: Anthropic | null = null;
function client() {
  // Lazy so the API key is only required at request time, not at build/import.
  if (!_client) _client = new Anthropic(); // reads ANTHROPIC_API_KEY
  return _client;
}

const nullableString = { type: ["string", "null"] } as const;
const nullableNumber = { type: ["number", "null"] } as const;

/** JSON schema the model must conform to (structured output). */
const INVOICE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    vendor_name: nullableString,
    invoice_number: nullableString,
    invoice_date: { ...nullableString, description: "ISO date yyyy-mm-dd" },
    due_date: { ...nullableString, description: "ISO date yyyy-mm-dd" },
    invoice_type: {
      // Nullable enum must use anyOf — a `type: [..]` array combined with `enum`
      // is rejected by structured-output schema validation.
      anyOf: [{ type: "string", enum: ["GST", "NonGST"] }, { type: "null" }],
      description: "GST if a GSTIN/tax is present, otherwise NonGST",
    },
    gstin: nullableString,
    subtotal_amount: nullableNumber,
    tax_amount: nullableNumber,
    total_amount: nullableNumber,
    currency: { ...nullableString, description: "ISO currency code, e.g. INR" },
    payment_method: nullableString,
    notes: nullableString,
  },
  required: [
    "vendor_name",
    "invoice_number",
    "invoice_date",
    "due_date",
    "invoice_type",
    "gstin",
    "subtotal_amount",
    "tax_amount",
    "total_amount",
    "currency",
    "payment_method",
    "notes",
  ],
} as const;

const SYSTEM_PROMPT = [
  "You extract structured data from a vendor invoice image or PDF.",
  "Invoices are mostly from local Indian vendors; some are handwritten, some are digital.",
  "Read carefully. Return only what is actually on the document.",
  "Use null for any field that is missing or unreadable — never guess or invent values.",
  "Dates must be ISO format yyyy-mm-dd. Amounts must be plain numbers (no currency symbols, no commas).",
  "invoice_type is 'GST' when a GSTIN or tax line is present, otherwise 'NonGST'.",
  "Default currency to 'INR' when an amount is present but the currency is not stated.",
].join(" ");

/**
 * Sends an invoice file to Claude and returns the extracted fields.
 * @param base64 file contents, base64-encoded (no data: prefix)
 * @param mediaType e.g. "application/pdf", "image/jpeg"
 */
export async function extractInvoice(
  base64: string,
  mediaType: string,
): Promise<ExtractedInvoice> {
  const isPdf = mediaType === "application/pdf";

  const documentBlock: Anthropic.ContentBlockParam = isPdf
    ? {
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data: base64 },
      }
    : {
        type: "image",
        source: {
          type: "base64",
          media_type: mediaType as
            | "image/jpeg"
            | "image/png"
            | "image/webp"
            | "image/gif",
          data: base64,
        },
      };

  const response = await client().messages.create({
    model: EXTRACTION_MODEL,
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    output_config: { format: { type: "json_schema", schema: INVOICE_SCHEMA } },
    messages: [
      {
        role: "user",
        content: [
          documentBlock,
          { type: "text", text: "Extract the invoice fields as JSON." },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("The model declined to process this document.");
  }

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No structured output returned from the model.");
  }

  const parsed = JSON.parse(textBlock.text) as Partial<ExtractedInvoice>;

  return {
    vendor_name: parsed.vendor_name ?? null,
    invoice_number: parsed.invoice_number ?? null,
    invoice_date: parsed.invoice_date ?? null,
    due_date: parsed.due_date ?? null,
    invoice_type: parsed.invoice_type ?? null,
    gstin: parsed.gstin ?? null,
    subtotal_amount: parsed.subtotal_amount ?? null,
    tax_amount: parsed.tax_amount ?? null,
    total_amount: parsed.total_amount ?? null,
    currency: parsed.currency ?? "INR",
    payment_method: parsed.payment_method ?? null,
    notes: parsed.notes ?? null,
  };
}
