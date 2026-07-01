import { Select } from "@/components/ui/select";
import type { Vendor } from "@/lib/types";

/**
 * Vendor dropdown — staff can only pick from the supervisor-managed list.
 * If the invoice already has a vendor not in the list (legacy data, or a name
 * read from an uploaded document), it's kept as a selectable option so nothing
 * is lost, but flagged so it can be corrected to a known vendor.
 */
export function VendorSelect({
  id,
  defaultValue,
  vendors,
}: {
  id?: string;
  defaultValue?: string | null;
  vendors: Vendor[];
}) {
  const current = defaultValue?.trim() || "";
  const match = vendors.find(
    (v) => v.name.toLowerCase() === current.toLowerCase(),
  );
  const selected = match ? match.name : current;

  return (
    <Select id={id} name="vendor_name" defaultValue={selected}>
      <option value="">Select a vendor…</option>
      {vendors.map((v) => (
        <option key={v.id} value={v.name}>
          {v.name}
        </option>
      ))}
      {current && !match && (
        <option value={current}>{current} (not in vendor list)</option>
      )}
    </Select>
  );
}
