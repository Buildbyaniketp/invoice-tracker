import { UploadInvoice } from "@/components/upload-invoice";
import { getVendors } from "@/lib/vendors";

export const metadata = { title: "Upload invoice · Invoice Tracker" };

export default async function UploadPage() {
  const vendors = await getVendors();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium tracking-tight">
          Upload an invoice
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload a photo or PDF — we&apos;ll read the details for you to review.
        </p>
      </div>
      <UploadInvoice vendors={vendors} />
    </div>
  );
}
