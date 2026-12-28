import { Suspense } from "react";
import { Explorer } from "@/explorer/Explorer";
import styles from "@/explorer/Explorer.module.css";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Explorer",
  description:
    "Pan and zoom through nine fractals in your browser, change their colours and settings, and share a link to any spot you find.",
  path: "/explorer/",
  image: "explorer",
  imageAlt: "Curling spirals in Seahorse Valley, on the edge of the Mandelbrot set.",
});

export default function ExplorerPage() {
  // The view comes from the address bar, so it can only be read in the browser.
  return (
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
  );
}
