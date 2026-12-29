import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrowserOnly } from "@/components/BrowserOnly";
import { JsonLd } from "@/components/JsonLd";
import { RichText } from "@/components/RichText";
import { SiteFooter } from "@/components/SiteFooter";
import { Explorer } from "@/components/explorer/Explorer";
import styles from "@/components/explorer/Explorer.module.css";
import { TOUR_IDS } from "@/lib/config/tours";
import { UI, explorerText, fractalsIn } from "@/lib/i18n";
import { languageInfo, localPath, type Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { appSchema, breadcrumbSchema } from "@/lib/schema";
import { explorerHref } from "@/lib/viewLink";

export function explorerMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].explorer;
  return pageMetadata({ lang, title, description, imageAlt, path: "/explorer/", image: "explorer.png" });
}

export function ExplorerView({ lang }: { lang: Lang }) {
  const { explorer, controls, nav, tours } = UI[lang];
  const waiting = (
    <div className={`${styles.explorer} ${styles.waiting}`} data-panel="">
      <h1 className={styles.hidden}>{controls.title}</h1>
      <noscript><p>{explorer.noScript}</p></noscript>
    </div>
  );
  return (
    <>
      <JsonLd data={appSchema({ lang, name: explorer.appName, description: explorer.description, path: "/explorer/", image: "explorer.png" })} />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.explore, "/explorer/"]])} />
      {/* The view comes from the address bar and saved preferences, so it can only be read in the browser. */}
      <Suspense fallback={waiting}>
        <BrowserOnly fallback={waiting}>
          <Explorer lang={lang} text={explorerText(lang)} numbers={languageInfo(lang).numbers} />
        </BrowserOnly>
      </Suspense>
      <section className={`band ${styles.about}`} data-depth="1" aria-labelledby="about">
        <h2 id="about">{explorer.about}</h2>
        <div>
          {explorer.aboutText.map((text) => <p key={text}><RichText lang={lang}>{text}</RichText></p>)}
          <ul>
            {fractalsIn(lang).map(({ slug, full }) => (
              <li key={slug}><Link href={localPath(lang, explorerHref(slug))}>{full}</Link></li>
            ))}
          </ul>
          <p>{explorer.aboutTours}</p>
          <ul>
            {TOUR_IDS.map((id) => (
              <li key={id}><Link href={localPath(lang, `/explorer/?tour=${id}`)}>{tours[id].title}</Link></li>
            ))}
          </ul>
        </div>
      </section>
      <SiteFooter lang={lang} />
    </>
  );
}
