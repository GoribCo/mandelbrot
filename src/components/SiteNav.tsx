"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SECTIONS, SECTION_IDS, sectionOf, type Section } from "@/lib/config/pages";
import { localPath, splitPath, type Lang } from "@/lib/i18n/languages";
import type { Ui } from "@/lib/i18n/types";
import { SearchButton } from "./Search";
import { SettingsButton } from "./SettingsMenu";
import styles from "./SiteNav.module.css";

const ICONS: Record<Section, ReactNode> = {
  fractals: <path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z" />,
  explore: <><circle cx="12" cy="12" r="8.500" /><path d="m15.800 8.200-2.300 5.300-5.300 2.300 2.300-5.300z" /></>,
  make: <path d="m4 20 1-4L16.500 4.500l3 3L8 19zM14 7l3 3" />,
  learn: <path d="M12 6.500C10 5 7 4.500 3.500 4.500V18c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20" />,
};

type Text = Ui["nav"];

/** The open part of the site, and whether its own page is open or one that belongs to it. */
function useCurrent() {
  const { path } = splitPath(usePathname());
  const section = sectionOf(path);
  return { isHome: path === "/", mark: (id: Section) => (id !== section ? undefined : path === SECTIONS[id][0] ? "page" : "true") } as const;
}

/** Links in the header, on laptops and larger. */
export function TopNav({ lang, text }: { lang: Lang; text: Text }) {
  const { mark } = useCurrent();
  return (
    <nav aria-label={text.label} className={styles.top}>
      {SECTION_IDS.map((id) => <Link key={id} href={localPath(lang, SECTIONS[id][0])} aria-current={mark(id)}>{text[id]}</Link>)}
    </nav>
  );
}

/** Tabs along the bottom of phones and tablets. */
export function TabBar({ lang, text, search, settings }: { lang: Lang; text: Text; search: Ui["search"]; settings: string }) {
  const { isHome, mark } = useCurrent();
  return (
    <nav aria-label={text.label} className={styles.tabs}>
      <Link href={localPath(lang, "/")} aria-current={isHome ? "page" : undefined}>
        <Icon><path d="M4 11.500 12 4l8 7.500V20h-5.500v-5h-5v5H4z" /></Icon>
        {text.home}
      </Link>
      {SECTION_IDS.map((id) => (
        <Link key={id} href={localPath(lang, SECTIONS[id][0])} aria-current={mark(id)}>
          <Icon>{ICONS[id]}</Icon>
          {text[id]}
        </Link>
      ))}
      <SearchButton text={search} className={styles.railOnly} />
      <SettingsButton lang={lang} label={settings} className={styles.railOnly} />
    </nav>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
}
