"use client";

import { Button } from "./ui/button";

/** Triggers the browser print dialog (Save as PDF) for the current report. */
export function PrintButton({ label = "Download PDF" }: { label?: string }) {
  return (
    <Button type="button" className="print:hidden" onClick={() => window.print()}>
      {label}
    </Button>
  );
}
