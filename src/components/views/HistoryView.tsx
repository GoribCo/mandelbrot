import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { Picture } from "@/components/Picture";
import { RichText } from "@/components/RichText";
import { SiteFooter } from "@/components/SiteFooter";
import { HISTORY_PATH, HISTORY_SOURCES, MOMENTS } from "@/lib/config/history";
import { UI } from "@/lib/i18n";
import { momentText } from "@/lib/i18n/history";
import type { Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { articleSchema, breadcrumbSchema } from "@/lib/schema";
import styles from "./history.module.css";

const IMAGE = "history.jpg";

export function historyMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].history;
  return pageMetadata({ lang, title, description, imageAlt, path: HISTORY_PATH, image: IMAGE });
}

/** Who found the fractals, and when. */
export function HistoryView({ lang }: { lang: Lang }) {
  const { history, how, nav } = UI[lang];
  const { title, description } = history;
  return (
    <>
      <JsonLd data={articleSchema({ lang, title, description, path: HISTORY_PATH, image: IMAGE, about: how.subjects.map((name) => ({ name })) })} />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.learn, "/learn/"], [history.nav, HISTORY_PATH]])} />
      <article className={styles.article}>
        <header>
          <h1>{history.heading}</h1>
          <p className="lead">{history.lead}</p>
        </header>
        <ol>
          {MOMENTS.map((moment) => {
            const { when, title: name, text } = momentText(lang, moment.id);
            return (
              <li key={moment.id}>
                <p className={styles.when}>{when}</p>
                <div className={styles.words}>
                  <h2>{name}</h2>
                  <p><RichText lang={lang}>{text}</RichText></p>
                </div>
                {"picture" in moment && <Picture name={moment.picture} alt="" sizes="(max-width: 45rem) 100vw, 20rem" />}
              </li>
            );
          })}
        </ol>
        <section className={styles.sources} aria-labelledby="sources">
          <h2 id="sources">{history.sources}</h2>
          <p>{history.sourcesNote}</p>
          <ul lang="en">
            {HISTORY_SOURCES.map(({ name, url }) => <li key={url}><a href={url}>{name}</a></li>)}
          </ul>
        </section>
      </article>
      <SiteFooter lang={lang} />
    </>
  );
}
