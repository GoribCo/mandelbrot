"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";
import styles from "./SiteNav.module.css";

/** Which part of the site is open. The export adds a trailing slash, so compare beginnings. */
function useSection() {
  const path = usePathname();
  if (path.startsWith("/fractals")) return "fractals";
  if (path.startsWith("/explorer")) return "explorer";
  if (path.startsWith("/how-it-works")) return "how";
  return path === "/" ? "home" : null;
}

/** Links in the header, on laptops and larger. */
export function TopNav() {
  const section = useSection();
  const current = (name: string) => (section === name ? "page" : undefined);
  return (
    <nav aria-label="Main" className={styles.top}>
      <Link href="/#fractals" aria-current={section === "fractals" ? "true" : undefined}>Fractals</Link>
      <Link href="/explorer/" aria-current={current("explorer")}>Explorer</Link>
      <Link href="/how-it-works/" aria-current={current("how")}>How it works</Link>
    </nav>
  );
}

/** Tabs along the bottom of phones and tablets. `children` is the list of fractals in the pop-up sheet. */
export function TabBar({ children }: { children: ReactNode }) {
  const section = useSection();
  const sheet = useRef<HTMLDivElement>(null);
  const current = (name: string) => (section === name ? "page" : undefined);
  return (
    <>
      <nav aria-label="Main" className={styles.tabs}>
        <Link href="/" aria-current={current("home")}>
          <Icon><path d="M4 11.5 12 4l8 7.500V20h-5.500v-5h-5v5H4z" /></Icon>
          Home
        </Link>
        <button type="button" popoverTarget="fractal-sheet" aria-current={section === "fractals" ? "true" : undefined}>
          <Icon><path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z" /></Icon>
          Fractals
        </button>
        <Link href="/explorer/" aria-current={current("explorer")}>
          <Icon><circle cx="12" cy="12" r="8.500" /><path d="m15.800 8.200-2.300 5.300-5.300 2.300 2.300-5.300z" /></Icon>
          Explorer
        </Link>
        <Link href="/how-it-works/" aria-current={current("how")}>
          <Icon><path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20" /></Icon>
          How it works
        </Link>
      </nav>
      <div
        ref={sheet}
        id="fractal-sheet"
        popover="auto"
        role="dialog"
        aria-label="Fractals"
        className={styles.sheet}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) sheet.current?.hidePopover();
        }}
      >
        {children}
      </div>
    </>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
}
