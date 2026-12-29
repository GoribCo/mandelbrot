import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { RichText } from "@/components/RichText";
import { SiteFooter } from "@/components/SiteFooter";
import { INFO, type InfoId } from "@/lib/config/info";
import { MAKER } from "@/lib/config/site";
import { UI, fractalIn } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema, questionsSchema } from "@/lib/schema";
import styles from "./info.module.css";

const WAYS = { issue: MAKER.contact, site: MAKER.url } as const;

export function infoMetadata(lang: Lang, id: InfoId): Metadata {
  const { title, description } = UI[lang][id];
  const { path, picture } = INFO[id];
  return pageMetadata({ lang, title, description, path, image: `${id}.jpg`, imageAlt: fractalIn(lang, picture)!.full });
}

/** Help, questions, contact, privacy and terms: a heading beside each short text. */
export function InfoView({ lang, id }: { lang: Lang; id: InfoId }) {
  const ui = UI[lang];
  const text = ui[id];
  const sections: readonly { heading: string; text: readonly string[] }[] = "sections" in text ? text.sections : [];
  const rich = (words: string) => <p key={words}><RichText lang={lang}>{words}</RichText></p>;
  return (
    <>
      <JsonLd data={breadcrumbSchema(lang, ui.nav.home, [[text.heading, INFO[id].path]])} />
      {id === "faq" && <JsonLd data={questionsSchema(ui.questions)} />}
      <article className="page">
        <h1>{text.heading}</h1>
        <p className="lead">{text.intro}</p>
        {"changed" in text && <p className={styles.changed}>{text.changed}</p>}
        {"ways" in text && (
          <ul className={styles.ways}>
            {(["issue", "site"] as const).map((way) => (
              <li key={way}>
                <h2>{text.ways[way].title}</h2>
                <p>{text.ways[way].note}</p>
                <a href={WAYS[way]} className="button">{text.ways[way].link}</a>
              </li>
            ))}
          </ul>
        )}
        <div className={styles.sections}>
          {sections.map(({ heading, text: words }) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <div>{words.map(rich)}</div>
            </section>
          ))}
          {id === "faq" && ui.questions.map(({ question, answer }) => (
            <section key={question}>
              <h2>{question}</h2>
              <div><p>{answer}</p></div>
            </section>
          ))}
        </div>
        {"more" in text && <div className={styles.more}>{rich(text.more)}</div>}
      </article>
      <SiteFooter lang={lang} />
    </>
  );
}
