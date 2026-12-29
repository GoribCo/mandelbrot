"use client";

import { useRef, type ReactNode } from "react";
import { openSearch } from "@/components/Search";
import type { ExplorerText } from "@/lib/i18n";
import type { FractalKind } from "@/lib/fractals";
import { fractalText } from "./names";
import styles from "./FractalMenu.module.css";

const GAP = 6;
const MARGIN = 12;

/** A button that opens a list of all fractals, to go from one to another. `children` is what the button shows. */
export function FractalMenu({ text, current, className, onPick, children }: {
  text: ExplorerText;
  current: FractalKind;
  className: string;
  /** Without an `id`, the whole fractal is meant. */
  onPick: (kind: FractalKind, id?: string) => void;
  children: ReactNode;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  /** Puts the list below the button. Phones and tablets ignore this and show a sheet. */
  function place() {
    if (!button.current || !menu.current) return;
    const { left, bottom } = button.current.getBoundingClientRect();
    const { style } = menu.current;
    style.setProperty("--left", `${left + window.scrollX}px`);
    style.setProperty("--top", `${bottom + GAP + window.scrollY}px`);
    style.setProperty("--height", `${document.documentElement.clientHeight - bottom - GAP - MARGIN}px`);
  }

  return (
    <>
      <button ref={button} type="button" popoverTarget="fractal-menu" className={className}>
        {children}
        <svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1.500 5 5 5-5" /></svg>
      </button>
      <div
        ref={menu}
        id="fractal-menu"
        popover="auto"
        role="dialog"
        aria-label={text.change}
        className={styles.menu}
        onToggle={(event) => {
          if (event.newState !== "open" || !menu.current) return;
          place();
          const chosen = menu.current.querySelector<HTMLElement>("[aria-current]");
          if (chosen) menu.current.scrollTop = chosen.offsetTop - menu.current.clientHeight / 2;
        }}
      >
        <button type="button" className={styles.search} onClick={() => {
          menu.current?.hidePopover();
          openSearch(({ slug, id }) => onPick(slug as FractalKind, id));
        }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6" /><path d="m15 15 5 5" /></svg>
          {text.search}
        </button>
        <button type="button" className={styles.typed} aria-current={current === "own" ? "true" : undefined} onClick={() => {
          menu.current?.hidePopover();
          if (current !== "own") onPick("own");
        }}><b>{text.own.name}</b><span>{text.own.hint}</span></button>
        {/* Columns in a box of limited height would run out of its side. */}
        <div className={styles.columns}>
          {text.families.map(({ name, fractals }) => (
            <section key={name}>
              <h2>{name}</h2>
              <ul>
                {fractals.map((slug) => (
                  <li key={slug}>
                    <button type="button" aria-current={slug === current ? "true" : undefined} onClick={() => {
                      menu.current?.hidePopover();
                      if (slug !== current) onPick(slug);
                    }}>{fractalText(text, slug).name}</button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
