import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { HeroChart } from "@/components/HeroChart";
import { JsonLd } from "@/components/JsonLd";
import { Questions } from "@/components/Questions";
import { SiteFooter } from "@/components/SiteFooter";
import { absoluteUrl } from "@/config/site";
import { UI, fill, fractalsIn } from "@/i18n";
import { localPath, type Lang } from "@/i18n/languages";
import { IMAGES } from "@/images";
import { pageMetadata } from "@/lib/metadata";
import { explorerHref } from "@/lib/view";
import styles from "./home.module.css";

export function homeMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].home;
  return pageMetadata({ lang, title, description, imageAlt, path: "/", image: "home" });
}

export function HomeView({ lang }: { lang: Lang }) {
  const { home, fractal: words, questions } = UI[lang];
  const fractals = fractalsIn(lang);
  /** One place from each fractal, drawn in the explorer's other colours. */
  const sights = fractals.flatMap((fractal) => {
    const place = fractal.places.findLast(({ paletteId }) => paletteId);
    return place ? [{ fractal, place }] : [];
  });
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: home.list,
          itemListElement: fractals.map(({ slug, full }, i) => ({
            "@type": "ListItem", position: i + 1, name: full, url: absoluteUrl(localPath(lang, `/fractals/${slug}/`)),
          })),
        }}
      />
      <section className={styles.hero}>
        <div className={styles.intro}>
          <h1>{home.heading}</h1>
          <p>{home.intro}</p>
          <Link href={localPath(lang, "/explorer/")} className="button">{home.open}</Link>
        </div>
        <HeroChart lang={lang} />
      </section>

      <section className={styles.legend} aria-labelledby="legend">
        <h2 id="legend">{home.legend}</h2>
        <dl>
          <div>
            <dt><i className={styles.land} />{home.land}</dt>
            <dd>{home.landNote}</dd>
          </div>
          <div>
            <dt><i className={styles.water} />{home.water}</dt>
            <dd>{home.waterNote}</dd>
          </div>
          <div>
            <dt><i className={styles.contour} />{home.contour}</dt>
            <dd>{home.contourNote}</dd>
          </div>
        </dl>
      </section>

      <section id="fractals" className={styles.fractals} aria-labelledby="fractals-title">
        <h2 id="fractals-title">{home.list}</h2>
        <ul>
          {fractals.map(({ slug, name, summary }) => (
            <li key={slug}>
              <Image src={IMAGES[slug]} alt={fill(words.whole, { name })} sizes="(max-width: 40rem) 100vw, 33vw" />
              <div>
                <h3><Link href={localPath(lang, `/fractals/${slug}/`)}>{name}</Link></h3>
                <p>{summary}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.sights} aria-labelledby="sights">
        <h2 id="sights">{home.sights}</h2>
        <p>{home.sightsNote}</p>
        <ul>
          {sights.map(({ fractal, place }) => (
            <li key={fractal.slug}>
              <Link href={localPath(lang, explorerHref(fractal.slug, place))}>
                <Image src={IMAGES[`${fractal.slug}-${place.id}`]} alt={fill(words.placeAlt, { place: place.name, name: fractal.full })} />
                <span>{place.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Questions title={home.questions} questions={questions} />
      <SiteFooter lang={lang} />
    </>
  );
}
