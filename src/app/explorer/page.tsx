import Link from "next/link";
import { Suspense } from "react";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter } from "@/components/SiteFooter";
import { FRACTALS, fullName } from "@/config/fractals";
import { Explorer } from "@/explorer/Explorer";
import styles from "@/explorer/Explorer.module.css";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema, explorerSchema } from "@/lib/schema";
import { explorerHref } from "@/lib/view";

const DESCRIPTION =
  "Zoom into the Mandelbrot set, Julia sets and 22 more fractals in your browser. Change colours and settings, and share a link to any spot.";

export const metadata = pageMetadata({
  title: "Mandelbrot and Julia set explorer",
  description: DESCRIPTION,
  path: "/explorer/",
  image: "explorer",
  imageAlt: "Curling spirals in Seahorse Valley, on the edge of the Mandelbrot set.",
});

export default function ExplorerPage() {
  // The view comes from the address bar, so it can only be read in the browser.
  return (
    <>
      <JsonLd data={explorerSchema(DESCRIPTION)} />
      <JsonLd data={breadcrumbSchema([["Explorer", "/explorer/"]])} />
      <Suspense
        fallback={
          <div className={`${styles.explorer} ${styles.waiting}`}>
            <h1 className={styles.title}>Explorer</h1>
            <noscript><p>The explorer needs JavaScript. The other pages work without it.</p></noscript>
          </div>
        }
      >
        <Explorer />
      </Suspense>
      <section className={styles.about} aria-labelledby="about">
        <h2 id="about">About the explorer</h2>
        <div>
          <p>
            The explorer draws 24 fractals live in your browser, and zooms in up to a trillion times. Drag to move, scroll or pinch to zoom, and double-click to jump closer.
          </p>
          <p>
            You can change the colours and the step limit. Many fractals also have settings of their own, such as the constant of a Julia set, the power of a Multibrot set or the number of circles in a gasket. The address updates as you go, so copying it saves the exact spot and settings.
          </p>
          <p>
            Start with one of these, or read <Link href="/how-it-works/">how it works</Link>:
          </p>
          <ul>
            {FRACTALS.map((fractal) => (
              <li key={fractal.slug}><Link href={explorerHref(fractal.slug)}>{fullName(fractal)}</Link></li>
            ))}
          </ul>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
