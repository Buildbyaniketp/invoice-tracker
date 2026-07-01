import { Select } from "@/components/ui/select";
import { PAYMENT_METHODS } from "@/lib/types";

/**
 * Payment-method dropdown with the standard options. If the invoice already has
 * a non-standard value (e.g. legacy free-text), it's preserved as an extra
 * option so the existing data still displays correctly.
 */
export function PaymentMethodSelect({
  id,
  name = "payment_method",
  defaultValue,
}: {
  id?: string;
  name?: string;
  defaultValue?: string | null;
}) {
  const current = defaultValue?.trim() || "";
  const isStandard = (PAYMENT_METHODS as readonly string[]).includes(current);

  return (
    <Select id={id} name={name} defaultValue={current}>
      <option value="">—</option>
      {PAYMENT_METHODS.map((m) => (
        <option key={m} value={m}>
          {m}
        </option>
      ))}
      {current && !isStandard && (
        <option value={current}>{current} (existing)</option>
      )}
    </Select>
  );
}
