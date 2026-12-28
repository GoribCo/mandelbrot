import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { SheetList } from "@/components/SheetList";
import { SiteFooter } from "@/components/SiteFooter";
import { SHEETS, sheetPath } from "@/config/sheets";
import { absoluteUrl } from "@/config/site";
import { UI } from "@/i18n";
import { localPath, type Lang } from "@/i18n/languages";
import { SHEET_TEXTS } from "@/i18n/sheets";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema } from "@/lib/schema";
import styles from "./sheet.module.css";

const PATH = "/classroom/";

export function classroomMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].classroom;
  return pageMetadata({ lang, title, description, imageAlt, path: PATH, image: "classroom.jpg" });
}

/** All the sheets to print. */
export function ClassroomView({ lang }: { lang: Lang }) {
  const { classroom, nav, home } = UI[lang];
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: classroom.title,
          itemListElement: SHEETS.map(({ id }, i) => ({
            "@type": "ListItem", position: i + 1, name: SHEET_TEXTS[lang][id].title, url: absoluteUrl(localPath(lang, sheetPath(id))),
          })),
        }}
      />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.classroom, PATH]])} />
      <header className={styles.intro}>
        <h1>{nav.classroom}</h1>
        <p>{classroom.intro}</p>
      </header>
      <SheetList lang={lang} />
      <p className={styles.after}><Link href={localPath(lang, "/how-it-works/")}>{classroom.how}</Link></p>
      <p className={styles.after}><Link href={localPath(lang, "/explorer/")}>{home.open}</Link></p>
      <SiteFooter lang={lang} />
    </>
  );
}
