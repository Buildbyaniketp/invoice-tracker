import { cn } from "@/lib/utils";
import type { PaymentStatus } from "@/lib/types";

const styles: Record<
  PaymentStatus,
  { label: string; className: string; dot: string }
> = {
  Paid: {
    label: "Paid",
    className: "bg-success/10 text-success border-success/25",
    dot: "bg-success",
  },
  PartiallyPaid: {
    label: "Partially Paid",
    className: "bg-warning/10 text-warning border-warning/25",
    dot: "bg-warning",
  },
  Pending: {
    label: "Unpaid",
    className: "bg-danger/10 text-danger border-danger/25",
    dot: "bg-danger",
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const s = styles[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        s.className,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden />
      {s.label}
    </span>
  );
}
