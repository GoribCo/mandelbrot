"use client";

/** Opens the print window, where a page can also be saved as a PDF file. */
export function PrintButton({ children }: { children: string }) {
  return <button type="button" className="button" onClick={() => window.print()}>{children}</button>;
}
