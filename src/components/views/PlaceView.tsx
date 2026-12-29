import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChartFrame } from "@/components/ChartFrame";
import { JsonLd } from "@/components/JsonLd";
import { Picture } from "@/components/Picture";
import { SpotLink } from "@/components/Recoloured";
import { ShareButton } from "@/components/ShareButton";
import { SiteFooter } from "@/components/SiteFooter";
import { placePath, placeShareImage } from "@/lib/config/places";
import { UI, fill, fractalIn } from "@/lib/i18n";
import { languageInfo, localPath, type Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { pictureNamed } from "@/lib/pictures";
import { breadcrumbSchema, pictureSchema } from "@/lib/schema";
import { pixelSizeFor } from "@/lib/view";
import { explorerHref } from "@/lib/viewLink";
import styles from "./place.module.css";

function find(lang: Lang, slug: string, id: string) {
  const fractal = fractalIn(lang, slug);
  const place = fractal?.places.find((other) => other.id === id);
  if (!fractal || !place) notFound();
  return { fractal, place };
}

/** Shared by the page's metadata and its structured data. */
function describe(lang: Lang, slug: string, id: string) {
  const { fractal, place } = find(lang, slug, id);
  const names = { place: place.name, name: fractal.full };
  return {
    lang,
    title: fill(UI[lang].place.title, names),
    description: `${place.note} ${fill(UI[lang].place.see, names)}`,
    path: placePath(slug, id),
    image: placeShareImage(slug, id),
    imageAlt: fill(UI[lang].fractal.placeAlt, names),
  };
}

export function placeMetadata(lang: Lang, slug: string, id: string): Metadata {
  return pageMetadata(describe(lang, slug, id));
}

const number = (value: number) => String(value).replace("-", "−");
const point = (x: number, y: number, real = false) =>
  real ? `${number(x)}, ${number(y)}` : `${number(x)} ${y < 0 ? "−" : "+"} ${Math.abs(y)}i`;

/** One place: its picture, where it is, and a way in. */
export function PlaceView({ lang, slug, id }: { lang: Lang; slug: string; id: string }) {
  const { fractal, place } = find(lang, slug, id);
  const { full, params: usual, constant, power, realAxes } = fractal;
  const { place: text, fractal: words, home, controls, nav } = UI[lang];
  const names = { place: place.name, name: full };
  const params = { ...usual, ...place.params };
  const { width, height } = pictureNamed(`${slug}-${id}`);
  const pixel = pixelSizeFor({ kind: fractal.slug, zoom: place.zoom }, width, height);
  const facts: [string, string][] = [
    [controls.centre, point(place.x, place.y, realAxes)],
    [controls.zoom, `${place.zoom.toLocaleString(languageInfo(lang).numbers)}×`],
    ...(constant ? [[constant, point(params.juliaRe, params.juliaIm)] as [string, string]] : []),
    ...(power ? [[power.label, String(params.power)] as [string, string]] : []),
  ];

  return (
    <>
      <JsonLd data={pictureSchema(describe(lang, slug, id))} />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.fractals, "/fractals/"], [full, `/fractals/${slug}/`], [place.name, placePath(slug, id)]])} />
      <article className={styles.article}>
        <div className={styles.words}>
          <div>
            <h1>{place.name}</h1>
            <p className={styles.fractal}><Link href={localPath(lang, `/fractals/${slug}/`)}>{full}</Link></p>
          </div>
          <p className={styles.note}>{place.note}</p>
          <div className={styles.actions}>
            <SpotLink href={localPath(lang, explorerHref(fractal.slug, place))} className="button">{home.dailyOpen}</SpotLink>
            <ShareButton path={localPath(lang, placePath(slug, id))} title={place.name} text={fill(text.title, names)}
              words={{ share: controls.share, copy: controls.copy, copied: controls.copied }} />
          </div>
        </div>
        <ChartFrame className={styles.chart} columns={5} rows={4} realAxes={realAxes} range={{
          left: place.x - (width / 2) * pixel, right: place.x + (width / 2) * pixel,
          bottom: place.y - (height / 2) * pixel, top: place.y + (height / 2) * pixel,
        }}>
          <Picture name={`${slug}-${id}`} paletteId={place.paletteId} alt={fill(words.placeAlt, names)} loading="eager" fetchPriority="high" />
        </ChartFrame>
        <dl className={styles.facts}>
          {facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>
      </article>

      <section className={`band ${styles.about}`} data-depth="1" aria-labelledby="about">
        <h2 id="about">{full}</h2>
        <div>
          <p>{fractal.summary}</p>
          <p>{fractal.body[0]}</p>
          <p><Link href={localPath(lang, `/fractals/${slug}/`)}>{fill(text.about, names)}</Link></p>
        </div>
      </section>

      <section className={`band ${styles.more}`} data-depth="2" aria-labelledby="more">
        <h2 id="more">{fill(text.more, names)}</h2>
        <ul>
          {fractal.places.filter((other) => other.id !== id).map((other) => (
            <li key={other.id}>
              <Link href={localPath(lang, placePath(slug, other.id))} prefetch={false}>
                <Picture name={`${slug}-${other.id}`} paletteId={other.paletteId} alt={fill(words.placeAlt, { place: other.name, name: full })} sizes="(max-width: 52rem) 50vw, 20vw" />
                <span>{other.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p><Link href={localPath(lang, "/gallery/")}>{text.all}</Link></p>
      </section>
      <SiteFooter lang={lang} />
    </>
  );
}
