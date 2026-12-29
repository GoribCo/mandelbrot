import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { LiveChart } from "@/components/LiveChart";
import { Picture } from "@/components/Picture";
import { Questions } from "@/components/Questions";
import { SiteFooter } from "@/components/SiteFooter";
import { Tex } from "@/components/Tex";
import { placePath } from "@/lib/config/places";
import { UI, familiesIn, fill, fractalIn, type LocalFractal } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { articleSchema, breadcrumbSchema } from "@/lib/schema";
import { explorerHref } from "@/lib/viewLink";
import styles from "./fractal.module.css";

/** Search results cut off long titles. */
const TITLE_LENGTH = 52;

/** Shared by the page's metadata and its structured data. */
function describe(lang: Lang, { slug, full, english, summary }: LocalFractal) {
  const { fractal: words } = UI[lang];
  const names = english ? [`${full} (${english})`, full] : [full];
  const titles = names.flatMap((name) => [`${name}: ${words.pictures}`, `${name}: ${words.formula}`]);
  return {
    lang,
    title: titles.find((title) => [...title].length <= TITLE_LENGTH) ?? titles[titles.length - 1],
    description: `${summary} ${words.see}`,
    path: `/fractals/${slug}/`,
    image: `${slug}.png`,
  };
}

export function fractalMetadata(lang: Lang, slug: string): Metadata {
  const fractal = fractalIn(lang, slug);
  if (!fractal) notFound();
  return pageMetadata({ ...describe(lang, fractal), imageAlt: fill(UI[lang].fractal.imageAlt, { name: fractal.full }) });
}

export function FractalView({ lang, slug }: { lang: Lang; slug: string }) {
  const fractal = fractalIn(lang, slug);
  if (!fractal) notFound();
  const { full: name, english, summary, body, formula, formulaNote, places } = fractal;
  const { fractal: words, nav, controls } = UI[lang];
  const family = familiesIn(lang).find(({ id }) => id === fractal.family)!;
  const at = family.fractals.findIndex((other) => other.slug === slug);
  const beside = (step: number) => family.fractals[(at + step + family.fractals.length) % family.fractals.length];

  return (
    <>
      <JsonLd data={articleSchema({ ...describe(lang, fractal), about: [{ name, description: summary, ...(english && { alternateName: english }) }] })} />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.fractals, "/fractals/"], [name, `/fractals/${slug}/`]])} />
      <article>
        <div className={styles.head}>
          <div className={styles.text}>
            <div>
              <h1>{name}</h1>
              {english && <p lang="en" className={styles.english}>{english}</p>}
            </div>
            <p className={styles.summary}>{summary}</p>
            <Link href={localPath(lang, explorerHref(fractal.slug))} className="button">{words.explore}</Link>
          </div>
          <LiveChart
            kind={fractal.slug}
            className={styles.chart}
            words={{ chart: fill(controls.chartOf, { name }), zoomIn: controls.zoomIn, zoomOut: controls.zoomOut }}
            picture={<Picture name={slug} alt={fill(words.whole, { name })} loading="eager" fetchPriority="high" />}
          />
        </div>
        <div className={styles.about}>
          <div className={styles.body}>
            {body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <section className={styles.rule} aria-labelledby="rule">
            <h2 id="rule">{words.rule}</h2>
            <div className="formula"><Tex block>{formula}</Tex></div>
            <p>{formulaNote}</p>
          </section>
        </div>
      </article>

      <section className="band" data-depth="1" aria-labelledby="places">
        <div className="band-top">
          <h2 id="places">{words.places}</h2>
          <Link href={localPath(lang, `/gallery/?f=${slug}`)}>{nav.gallery}</Link>
        </div>
        <ul className={styles.places}>
          {places.map((place) => (
            <li key={place.id}>
              <Link href={localPath(lang, placePath(slug, place.id))} prefetch={false}>
                <Picture name={`${slug}-${place.id}`} paletteId={place.paletteId} alt={fill(words.placeAlt, { place: place.name, name })} />
                <h3>{place.name}</h3>
                <p>{place.note}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Questions title={fill(words.questions, { name })} questions={fractal.questions} />
      <nav className="band" data-depth="3" aria-labelledby="family">
        <div className="band-top">
          <h2 id="family">{words.family}</h2>
          <Link href={localPath(lang, `/fractals/#${family.id}`)}>{family.name}</Link>
        </div>
        <ul className={styles.beside}>
          {([[words.previous, beside(-1)], [words.next, beside(1)]] as const).map(([label, other]) => (
            <li key={label}>
              <Link href={localPath(lang, `/fractals/${other.slug}/`)}>
                <Picture name={other.slug} alt="" sizes="8rem" />
                <b>{fill(label, { name: other.name })}</b>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <SiteFooter lang={lang} />
    </>
  );
}
