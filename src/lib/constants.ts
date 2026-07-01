/** App-wide constants. */

/**
 * Claude model used for invoice extraction.
 * Opus 4.8 is the default for best accuracy on handwritten invoices.
 * Switch to "claude-sonnet-4-6" here (one line) if you want lower cost at volume.
 */
export const EXTRACTION_MODEL = "claude-opus-4-8";

/** Supabase Storage bucket holding the original uploaded invoice files (private). */
export const INVOICE_BUCKET = "invoices";

/** How long signed file URLs stay valid, in seconds (10 minutes). */
export const SIGNED_URL_TTL = 60 * 10;

/**
 * Accepted upload MIME types. (HEIC is intentionally excluded — Claude vision
 * and most browsers can't render it; users get a clear "unsupported" message.)
 */
export const ACCEPTED_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

/** Max upload size in bytes (Claude PDF/request limit is 32 MB). */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
