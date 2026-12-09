"use client";

import { Download } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-red px-4 py-2 text-sm font-extrabold text-white shadow-card transition hover:bg-red-600 active:scale-95">
      <Download className="h-4 w-4" /> Download PDF
    </button>
  );
}
