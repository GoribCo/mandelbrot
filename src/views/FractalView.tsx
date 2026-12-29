import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChartFrame } from "@/components/ChartFrame";
import { JsonLd } from "@/components/JsonLd";
import { Picture } from "@/components/Picture";
import { Questions } from "@/components/Questions";
import { SiteFooter } from "@/components/SiteFooter";
import { Tex } from "@/components/Tex";
import { placePath } from "@/config/places";
import { UI, fill, fractalIn, type LocalFractal } from "@/i18n";
import { localPath, type Lang } from "@/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { articleSchema, breadcrumbSchema } from "@/lib/schema";
import { pictureNamed } from "@/lib/pictures";
import { explorerHref, pixelSizeFor } from "@/lib/view";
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
  const { full: name, english, summary, body, formula, formulaNote, home, places } = fractal;
  const { fractal: words, nav } = UI[lang];
  const picture = pictureNamed(slug);
  const pixel = pixelSizeFor({ kind: fractal.slug, zoom: 1 }, picture.width, picture.height);
  const range = {
    left: home.x - (picture.width / 2) * pixel,
    right: home.x + (picture.width / 2) * pixel,
    bottom: home.y - (picture.height / 2) * pixel,
    top: home.y + (picture.height / 2) * pixel,
  };

  return (
    <>
      <JsonLd data={articleSchema({ ...describe(lang, fractal), about: [{ name, description: summary, ...(english && { alternateName: english }) }] })} />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[name, `/fractals/${slug}/`]])} />
      <article className={styles.article}>
        <div className={styles.text}>
          <div>
            <h1>{name}</h1>
            {english && <p lang="en" className={styles.english}>{english}</p>}
          </div>
          <p className={styles.summary}>{summary}</p>
          <div>
            <div className="formula"><Tex block>{formula}</Tex></div>
            <p className={styles.note}>{formulaNote}</p>
          </div>
          <Link href={localPath(lang, explorerHref(fractal.slug))} className="button">{words.explore}</Link>
        </div>
        <ChartFrame range={range} columns={6} rows={5} realAxes={fractal.realAxes} className={styles.chart}>
          <Picture name={slug} alt={fill(words.whole, { name })} loading="eager" fetchPriority="high" />
        </ChartFrame>
        <div className={styles.body}>
          {body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </article>

      <section className={styles.places} aria-labelledby="places">
        <h2 id="places">{words.places}</h2>
        <ul>
          {places.map((place) => (
            <li key={place.id}>
              <Picture name={`${slug}-${place.id}`} paletteId={place.paletteId} alt={fill(words.placeAlt, { place: place.name, name })} />
              <h3><Link href={localPath(lang, placePath(slug, place.id))} prefetch={false}>{place.name}</Link></h3>
              <p>{place.note}</p>
            </li>
          ))}
        </ul>
      </section>
      <Questions title={fill(words.questions, { name })} questions={fractal.questions} />
      <SiteFooter lang={lang} />
    </>
  );
}
