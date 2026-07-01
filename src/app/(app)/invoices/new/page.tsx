import { CreateInvoiceForm } from "@/components/create-invoice-form";
import { Card, CardBody } from "@/components/ui/card";
import { getVendors } from "@/lib/vendors";

export const metadata = { title: "Add invoice · Invoice Tracker" };

export default async function NewInvoicePage() {
  const vendors = await getVendors();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium tracking-tight">
          Add an invoice manually
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the details by hand (no file upload).
        </p>
      </div>
      <Card>
        <CardBody>
          <CreateInvoiceForm vendors={vendors} submitLabel="Add invoice" />
        </CardBody>
      </Card>
    </div>
  );
}
