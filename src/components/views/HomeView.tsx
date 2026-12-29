import type { Metadata } from "next";
import Link from "next/link";
import { DailyPlace } from "@/components/DailyPlace";
import { JsonLd } from "@/components/JsonLd";
import { LiveChart } from "@/components/LiveChart";
import { LessonThumb, LESSONS, ThingThumb, THINGS, lessonText, thingText } from "@/components/Lists";
import { Picture } from "@/components/Picture";
import { SiteFooter } from "@/components/SiteFooter";
import { HERO } from "@/lib/config/hero";
import { placePath } from "@/lib/config/places";
import { absoluteUrl } from "@/lib/config/site";
import { UI, familiesIn, fill, fractalIn, fractalsIn } from "@/lib/i18n";
import { languageInfo, localPath, type Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { DEFAULT_PALETTE } from "@/lib/palettes";
import { infoFor } from "@/lib/view";
import { explorerHref } from "@/lib/viewLink";
import styles from "./home.module.css";

export function homeMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].home;
  return pageMetadata({ lang, title, description, imageAlt, path: "/", image: "home.png" });
}

/** The hero picture is laid out just as the chart that takes its place, so that nothing jumps. */
const { home: AREA } = infoFor("mandelbrot");
const LAYOUT = {
  "--w": HERO.width / AREA.width,
  "--h": HERO.width / AREA.height,
  "--mid": (AREA.x - (HERO.x - HERO.width / 2)) / HERO.width,
} as React.CSSProperties;

export function HomeView({ lang }: { lang: Lang }) {
  const { home, fractal: words, controls, make, learn } = UI[lang];
  const fractals = fractalsIn(lang);
  const families = familiesIn(lang);
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: home.choose,
          itemListElement: families.map(({ id, name }, i) => ({
            "@type": "ListItem", position: i + 1, name, url: absoluteUrl(localPath(lang, `/fractals/#${id}`)),
          })),
        }}
      />
      <LiveChart
        kind="mandelbrot"
        className={styles.hero}
        words={{ chart: fill(controls.chartOf, { name: fractalIn(lang, "mandelbrot")!.full }), zoomIn: controls.zoomIn, zoomOut: controls.zoomOut }}
        starts={fractals.map(({ full, places }) => ({ full, places: places.map(({ name }) => name) }))}
        actions={{ href: localPath(lang, "/explorer/"), open: home.open, go: home.go }}
        picture={<Picture name="hero" alt={home.chartAlt} loading="eager" fetchPriority="high" className={styles.chart} style={LAYOUT} />}
      >
        <h1>{home.heading}</h1>
        <p>{home.intro}</p>
      </LiveChart>

      <section className="band" data-depth="1" aria-labelledby="choose">
        <div className="band-top">
          <h2 id="choose">{home.choose}</h2>
          <Link href={localPath(lang, "/fractals/")}>{home.all}</Link>
        </div>
        <ul className={styles.families}>
          {families.map(({ id, name, note, fractals: [first] }) => (
            <li key={id}>
              <Link href={localPath(lang, `/fractals/#${id}`)}>
                <Picture name={first.slug} alt="" sizes="(max-width: 52rem) 50vw, 33vw" />
                <h3>{name}</h3>
                <p>{note}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <DailyPlace
        numbers={languageInfo(lang).numbers}
        text={{
          title: home.daily, open: home.dailyOpen, message: home.dailyMessage,
          share: controls.share, copy: controls.copy, copied: controls.copied, alt: words.placeAlt,
        }}
        choices={fractals.flatMap(({ slug, full, places }) => places.map((place) => ({
          picture: `${slug}-${place.id}`,
          paletteId: place.paletteId ?? DEFAULT_PALETTE.id,
          name: place.name, note: place.note, fractal: full,
          href: localPath(lang, explorerHref(slug, place)),
          page: localPath(lang, placePath(slug, place.id)),
        })))}
      />

      <div className={`band ${styles.pairs}`} data-depth="3">
        <section aria-labelledby="make">
          <h2 id="make"><Link href={localPath(lang, "/make/")}>{make.heading}</Link></h2>
          <ul>
            {THINGS.slice(0, 4).map((thing) => {
              const { title, note, path } = thingText(lang, thing);
              return <li key={thing}><Link href={localPath(lang, path)}><ThingThumb of={thing} /><span><b>{title}</b>{note}</span></Link></li>;
            })}
          </ul>
        </section>
        <section aria-labelledby="learn">
          <h2 id="learn"><Link href={localPath(lang, "/learn/")}>{learn.heading}</Link></h2>
          <ul>
            {LESSONS.map((lesson) => {
              const { title, note, path } = lessonText(lang, lesson);
              return <li key={lesson}><Link href={localPath(lang, path)}><LessonThumb of={lesson} /><span><b>{title}</b>{note}</span></Link></li>;
            })}
          </ul>
        </section>
      </div>
      <SiteFooter lang={lang} />
    </>
  );
}
