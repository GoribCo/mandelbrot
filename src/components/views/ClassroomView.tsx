import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { SheetList } from "@/components/SheetList";
import { SiteFooter } from "@/components/SiteFooter";
import { SHEETS, sheetPath } from "@/lib/config/sheets";
import { absoluteUrl } from "@/lib/config/site";
import { UI } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";
import { sheetText } from "@/lib/i18n/sheets";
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
  const { classroom, nav } = UI[lang];
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: classroom.title,
          itemListElement: SHEETS.map(({ id }, i) => ({
            "@type": "ListItem", position: i + 1, name: sheetText(lang, id).title, url: absoluteUrl(localPath(lang, sheetPath(id))),
          })),
        }}
      />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.learn, "/learn/"], [nav.classroom, PATH]])} />
      <div className="page">
        <header className={styles.intro}>
          <h1>{nav.classroom}</h1>
          <p className="lead">{classroom.intro}</p>
        </header>
        <SheetList lang={lang} />
        <p><Link href={localPath(lang, "/how-it-works/")}>{classroom.how}</Link></p>
      </div>
      <SiteFooter lang={lang} />
    </>
  );
}
