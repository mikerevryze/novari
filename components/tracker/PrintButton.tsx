"use client";

import { buttonClass } from "@/components/Button";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={buttonClass("primary", "print:hidden")}>
      Save as PDF
    </button>
  );
}
