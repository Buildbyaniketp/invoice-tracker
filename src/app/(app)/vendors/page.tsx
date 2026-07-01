import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getVendors } from "@/lib/vendors";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { AddVendorForm } from "@/components/add-vendor-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteVendorAction } from "@/app/(app)/invoices/actions";

export const metadata = { title: "Vendors · Invoice Tracker" };

export default async function VendorsPage() {
  const { profile } = await requireUser();
  if (profile.role !== "manager") redirect("/invoices");

  const vendors = await getVendors();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium tracking-tight">
          Vendors
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage the vendor list. Staff can only choose vendors from here when
          adding or editing invoices.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add a vendor</CardTitle>
        </CardHeader>
        <CardBody>
          <AddVendorForm />
        </CardBody>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>
            {vendors.length} vendor{vendors.length === 1 ? "" : "s"}
          </CardTitle>
        </CardHeader>
        {vendors.length === 0 ? (
          <CardBody className="text-sm text-muted-foreground">
            No vendors yet. Add your first one above.
          </CardBody>
        ) : (
          <ul className="divide-y divide-border/60">
            {vendors.map((v) => (
              <li
                key={v.id}
                className="flex items-center justify-between gap-4 px-5 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{v.name}</p>
                  {v.gstin && (
                    <p className="text-xs text-muted-foreground tnum">
                      GSTIN {v.gstin}
                    </p>
                  )}
                </div>
                <ConfirmDialog
                  ariaLabel={`Remove ${v.name}`}
                  trigger="Remove"
                  triggerClassName="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-danger transition-colors hover:bg-danger/10"
                  title={`Remove ${v.name}?`}
                  description="This removes the vendor from the selectable list. Existing invoices keep their vendor name."
                  confirmLabel="Remove vendor"
                  action={deleteVendorAction}
                  hiddenFields={{ id: v.id }}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
