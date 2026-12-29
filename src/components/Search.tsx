"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BASE_PATH } from "@/lib/config/site";
import { placePath } from "@/lib/config/paths";
import { localPath, type Lang } from "@/lib/i18n/languages";
import type { Ui } from "@/lib/i18n/types";
import type { SearchList } from "@/lib/search";
import { findIn, type Found } from "@/lib/search";
import { DEFAULT_PALETTE } from "@/lib/palettes";
import { RecolouredImage } from "./Recoloured";
import styles from "./Search.module.css";

type Pick = (found: Found) => void;
let show: ((pick?: Pick) => void) | undefined;
/** Opens the search. With `pick`, a result goes there instead of opening its page. */
export const openSearch = (pick?: Pick) => show?.(pick);

const MOST = 40;

export function SearchButton({ text, className = "" }: { text: Ui["search"]; className?: string }) {
  return (
    <button type="button" aria-label={text.label} aria-haspopup="dialog" title={text.label} className={`${styles.button} ${className}`} onClick={() => openSearch()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6" /><path d="m15 15 5 5" /></svg>
      <span className={styles.long}>{text.label}</span>
      <span className={styles.short}>{text.short}</span>
    </button>
  );
}

/** One per page. The names are fetched when it is first opened, to keep the pages light. */
export function SearchDialog({ lang, text }: { lang: Lang; text: Ui["search"] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pick = useRef<Pick>(undefined);
  const [list, setList] = useState<SearchList | "failed" | null>(null);
  const [asked, setAsked] = useState(false);
  const [words, setWords] = useState("");

  useEffect(() => {
    show = (next) => {
      pick.current = next;
      setWords("");
      setAsked(true);
      if (!dialog.current?.open) dialog.current?.showModal();
      input.current?.focus();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if ((event.target as Element).closest("input, textarea, select, dialog, [contenteditable]")) return;
      event.preventDefault();
      openSearch();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      show = undefined;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!asked || (list && list !== "failed")) return;
    let current = true;
    fetch(`${BASE_PATH}${localPath(lang, "/search.json")}`)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(response.statusText))))
      .then((found: SearchList) => current && setList(found), () => current && setList("failed"));
    return () => {
      current = false;
    };
    // A failed list is asked for again the next time the search opens.
  }, [asked, lang, list]);

  const found = useMemo(() => (list && list !== "failed" ? findIn(list, words).slice(0, MOST) : []), [list, words]);

  /** The arrow keys walk through the results. */
  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const stops = [input.current!, ...dialog.current!.querySelectorAll<HTMLElement>("li a")];
    const next = stops[stops.indexOf(document.activeElement as HTMLElement) + (event.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    next.focus();
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-label={text.label} onKeyDown={onKeyDown}
      onClose={() => setAsked(false)}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
      <form onSubmit={(event) => {
        event.preventDefault();
        if (words) dialog.current?.querySelector<HTMLElement>("li a")?.click();
      }}>
        <input ref={input} type="search" value={words} placeholder={text.label} aria-label={text.label} autoComplete="off" enterKeyHint="go"
          onChange={(event) => setWords(event.target.value)} />
        <button type="button" aria-label={text.close} onClick={() => dialog.current?.close()}>×</button>
      </form>
      {asked && (
        <ul>
          {found.map((item) => (
            <li key={`${item.slug} ${item.id}`}>
              <Link href={localPath(lang, item.id ? placePath(item.slug, item.id) : `/fractals/${item.slug}/`)} prefetch={false}
                onClick={(event) => {
                  if (pick.current) {
                    event.preventDefault();
                    pick.current(item);
                  }
                  dialog.current?.close();
                }}>
                <RecolouredImage name={item.id ? `${item.slug}-${item.id}` : item.slug} src={item.src} own={item.paletteId ?? DEFAULT_PALETTE.id} width={800} height={600} alt="" />
                <span><b>{item.name}</b><small>{item.of}</small></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p role="status">{list === "failed" ? text.failed : list && !found.length ? text.none : ""}</p>
    </dialog>
  );
}
