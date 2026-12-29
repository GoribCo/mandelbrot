import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { LESSONS, LessonThumb, lessonText } from "@/components/Lists";
import { Legend } from "@/components/Recoloured";
import { SiteFooter } from "@/components/SiteFooter";
import { UI } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { absoluteUrl } from "@/lib/config/site";
import { breadcrumbSchema } from "@/lib/schema";
import styles from "./list.module.css";

const PATH = "/learn/";

export function learnMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].learn;
  return pageMetadata({ lang, title, description, imageAlt, path: PATH, image: "learn.jpg" });
}

export function LearnView({ lang }: { lang: Lang }) {
  const { learn: text, nav } = UI[lang];
  const list = LESSONS.map((id) => ({ id, ...lessonText(lang, id) }));
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: text.title,
          itemListElement: list.map(({ title, path }, i) => ({ "@type": "ListItem", position: i + 1, name: title, url: absoluteUrl(localPath(lang, path)) })),
        }}
      />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.learn, PATH]])} />
      <div className="page">
        <h1>{text.heading}</h1>
        <p className="lead">{text.intro}</p>
        <ul className={styles.list}>
          {list.map(({ id, title, note, path }) => (
            <li key={id} id={id}>
              <Link href={localPath(lang, path)}>
                <LessonThumb of={id} />
                <h2>{title}</h2>
                <p>{note}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <section className="band" data-depth="1" aria-labelledby="legend">
        <div className="band-top"><h2 id="legend">{text.legend}</h2></div>
        <div className={styles.legend}>
          <Legend
            entries={{
              land: { name: text.land, note: text.landNote },
              water: { name: text.water, note: text.waterNote },
              contour: { name: text.contour, note: text.contourNote },
            }}
          />
        </div>
      </section>
      <SiteFooter lang={lang} />
    </>
  );
}
