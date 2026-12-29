import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Picture } from "@/components/Picture";
import { SiteFooter } from "@/components/SiteFooter";
import { PLACES } from "@/lib/config/places";
import { absoluteUrl } from "@/lib/config/site";
import { UI, familiesIn, fill } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema } from "@/lib/schema";
import styles from "./fractals.module.css";

const PATH = "/fractals/";

export function fractalsMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].fractals;
  return pageMetadata({ lang, title, description, imageAlt, path: PATH, image: "fractals.jpg" });
}

/** All fractals, by family. */
export function FractalsView({ lang }: { lang: Lang }) {
  const { fractals: text, nav } = UI[lang];
  const families = familiesIn(lang);
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: text.title,
          itemListElement: families.flatMap(({ fractals }) => fractals).map(({ slug, full }, i) => ({
            "@type": "ListItem", position: i + 1, name: full, url: absoluteUrl(localPath(lang, `/fractals/${slug}/`)),
          })),
        }}
      />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.fractals, PATH]])} />
      <div className="page">
        <h1>{nav.fractals}</h1>
        <p className="lead">{text.intro}</p>
        <nav aria-label={nav.fractals} className={styles.jump}>
          {families.map(({ id, name }) => <a key={id} href={`#${id}`}>{name}</a>)}
          <Link href={localPath(lang, "/gallery/")}>{fill(text.gallery, { count: String(PLACES.length) })}</Link>
        </nav>
        {families.map(({ id, name, note, fractals }) => (
          <section key={id} id={id} aria-labelledby={`${id}-name`} className={styles.family}>
            <div>
              <h2 id={`${id}-name`}>{name}</h2>
              <p>{note}</p>
            </div>
            <ul>
              {fractals.map((fractal) => (
                <li key={fractal.slug}>
                  <Link href={localPath(lang, `/fractals/${fractal.slug}/`)}>
                    <Picture name={fractal.slug} alt="" sizes="(max-width: 52rem) 33vw, 20vw" />
                    <h3>{fractal.name}</h3>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <SiteFooter lang={lang} />
    </>
  );
}
