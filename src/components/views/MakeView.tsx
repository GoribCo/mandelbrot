import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { THINGS, ThingThumb, thingText } from "@/components/Lists";
import { SiteFooter } from "@/components/SiteFooter";
import { UI } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { absoluteUrl } from "@/lib/config/site";
import { breadcrumbSchema } from "@/lib/schema";
import styles from "./list.module.css";

const PATH = "/make/";

export function makeMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].make;
  return pageMetadata({ lang, title, description, imageAlt, path: PATH, image: "make.jpg" });
}

export function MakeView({ lang }: { lang: Lang }) {
  const { make: text, nav } = UI[lang];
  const list = THINGS.map((id) => ({ id, ...thingText(lang, id) }));
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: text.title,
          itemListElement: list.map(({ title, path }, i) => ({ "@type": "ListItem", position: i + 1, name: title, url: absoluteUrl(localPath(lang, path)) })),
        }}
      />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.make, PATH]])} />
      <div className="page">
        <h1>{text.heading}</h1>
        <p className="lead">{text.intro}</p>
        <ul className={styles.list}>
          {list.map(({ id, title, note, path }) => (
            <li key={id} id={id}>
              <Link href={localPath(lang, path)}>
                <ThingThumb of={id} />
                <h2>{title}</h2>
                <p>{note}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <SiteFooter lang={lang} />
    </>
  );
}
