import type { Invoice } from "@/lib/types";

/**
 * Shows the original uploaded invoice (image inline, PDF embedded) plus an
 * explicit "Open original" link. `url` is a short-lived signed URL from
 * Supabase Storage, generated server-side per page load.
 */
export function FileViewer({
  url,
  fileType,
}: {
  url: string | null;
  fileType: Invoice["file_type"];
}) {
  if (!url) {
    return (
      <div className="flex h-48 items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
        No file attached to this invoice.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {fileType === "pdf" ? (
        <iframe
          src={url}
          title="Invoice document"
          className="h-[70vh] w-full rounded-md border border-border bg-white"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="Uploaded invoice"
          className="max-h-[70vh] w-full rounded-md border border-border object-contain"
        />
      )}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center text-sm font-medium text-primary hover:underline"
      >
        Open original ↗
      </a>
    </div>
  );
}
