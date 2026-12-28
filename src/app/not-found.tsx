import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Page not found | Fractal Charts",
  description: "There is no page at this address.",
};

export default function NotFound() {
  return (
    <>
      <section style={{ padding: "14vh var(--gutter)", display: "grid", gap: "1.2rem", justifyItems: "start" }}>
        <h1>This spot is not on the chart</h1>
        <p>There is no page at this address. It may have moved, or the link may have a typo.</p>
        <Link href="/" className="button">Go to the home page</Link>
      </section>
      <SiteFooter />
    </>
  );
}
