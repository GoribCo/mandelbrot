"use client";

import { useEffect, useSyncExternalStore } from "react";
import { BASE_PATH, SITE_NAME } from "@/lib/config/site";
import { languageInfo, localPath, splitPath, type Lang } from "@/lib/i18n/languages";
import type { Ui } from "@/lib/i18n/types";

/** The language comes from the address that was asked for, which only the browser knows. */
export function NotFoundText({ texts }: { texts: Record<Lang, Ui["notFound"]> }) {
  const lang = useSyncExternalStore(
    () => () => {},
    () => splitPath(window.location.pathname.slice(BASE_PATH.length)).lang,
    () => "en" as const,
  );
  const text = texts[lang];
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.script = languageInfo(lang).script;
  }, [lang]);
  // Plain links: this page is outside the site's layouts.
  const home = `${BASE_PATH}${localPath(lang, "/")}`;
  return (
    <div lang={lang}>
      <header className="site-header"><a href={home} className="site-name">{SITE_NAME}</a></header>
      <section style={{ padding: "14vh var(--gutter)", display: "grid", gap: "1.2rem", justifyItems: "start" }}>
        <h1>{text.heading}</h1>
        <p>{text.text}</p>
        <a href={home} className="button">{text.home}</a>
      </section>
    </div>
  );
}
