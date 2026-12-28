import type { Metadata } from "next";
import Link from "next/link";
import { DailyPlace } from "@/components/DailyPlace";
import { HeroChart } from "@/components/HeroChart";
import { JsonLd } from "@/components/JsonLd";
import { Picture } from "@/components/Picture";
import { Questions } from "@/components/Questions";
import { Legend, SpotLink } from "@/components/Recoloured";
import { SiteFooter } from "@/components/SiteFooter";
import { PLACES, placePath } from "@/config/places";
import { PLANT_PATH, SNOWFLAKE_PATH, absoluteUrl } from "@/config/site";
import { UI, fill, fractalsIn } from "@/i18n";
import { languageInfo, localPath, type Lang } from "@/i18n/languages";
import { IMAGES } from "@/images";
import { plantSvg, snowflakeSvg } from "@/lib/designSvg";
import { pageMetadata } from "@/lib/metadata";
import { DEFAULT_PALETTE } from "@/lib/palettes";
import { PLANTS } from "@/lib/plant";
import { LINES } from "@/lib/snowflake";
import { explorerHref } from "@/lib/view";
import styles from "./home.module.css";

/** Small enough to be part of the page. */
const SNOWFLAKE = snowflakeSvg({ base: "hexagon", line: LINES.koch, inwards: false, steps: 3, colours: "night" }, 480, 300);
const PLANT = plantSvg({ ...PLANTS.tree, steps: 7, colours: "chart" }, 480, 300);

export function homeMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].home;
  return pageMetadata({ lang, title, description, imageAlt, path: "/", image: "home.png" });
}

export function HomeView({ lang }: { lang: Lang }) {
  const { home, fractal: words, questions, controls, makers } = UI[lang];
  const fractals = fractalsIn(lang);
  /** One place from each fractal, drawn in colours of its own unless others are chosen. */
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

      <DailyPlace
        numbers={languageInfo(lang).numbers}
        text={{
          title: home.daily, open: home.dailyOpen, message: home.dailyMessage,
          share: controls.share, copy: controls.copy, copied: controls.copied, alt: words.placeAlt,
        }}
        choices={fractals.flatMap(({ slug, full, places }) => places.map((place) => ({
          picture: `${slug}-${place.id}`,
          src: IMAGES[`${slug}-${place.id}`].src,
          paletteId: place.paletteId ?? DEFAULT_PALETTE.id,
          name: place.name, note: place.note, fractal: full,
          href: localPath(lang, explorerHref(slug, place)),
          page: localPath(lang, placePath(slug, place.id)),
        })))}
      />

      <section className={styles.legend} aria-labelledby="legend">
        <h2 id="legend">{home.legend}</h2>
        <Legend
          entries={{
            land: { name: home.land, note: home.landNote },
            water: { name: home.water, note: home.waterNote },
            contour: { name: home.contour, note: home.contourNote },
          }}
        />
      </section>

      <section id="fractals" className={styles.fractals} aria-labelledby="fractals-title">
        <h2 id="fractals-title">{home.list}</h2>
        <ul>
          {fractals.map(({ slug, name, summary }) => (
            <li key={slug}>
              <Picture name={slug} alt={fill(words.whole, { name })} sizes="(max-width: 40rem) 100vw, 33vw" />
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
              <SpotLink href={localPath(lang, explorerHref(fractal.slug, place))}>
                <Picture name={`${fractal.slug}-${place.id}`} paletteId={place.paletteId} alt={fill(words.placeAlt, { place: place.name, name: fractal.full })} />
                <span>{place.name}</span>
              </SpotLink>
            </li>
          ))}
        </ul>
        <p className={styles.all}><Link href={localPath(lang, "/gallery/")}>{fill(home.gallery, { count: String(PLACES.length) })}</Link></p>
      </section>
      <section className={styles.make} aria-labelledby="make">
        <h2 id="make">{makers.home.title}</h2>
        <p>{makers.home.note}</p>
        <ul>
          {[
            { path: SNOWFLAKE_PATH, text: makers.snowflake, svg: SNOWFLAKE },
            { path: PLANT_PATH, text: makers.plant, svg: PLANT },
          ].map(({ path, text, svg }) => (
            <li key={path}>
              <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
              <h3><Link href={localPath(lang, path)}>{text.heading}</Link></h3>
              <p>{text.intro}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.uses}>
        <div>
          <h2>{home.forClass.title}</h2>
          <p>{home.forClass.note}</p>
          <p><Link href={localPath(lang, "/classroom/")}>{home.forClass.link}</Link></p>
        </div>
        <div>
          <h2>{home.forSite.title}</h2>
          <p>{home.forSite.note}</p>
          <p><Link href={localPath(lang, "/explorer/")}>{home.forSite.link}</Link></p>
        </div>
      </section>
      <Questions title={home.questions} questions={questions} />
      <SiteFooter lang={lang} />
    </>
  );
}
